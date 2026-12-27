import type { Answer, Recorded } from '../../server/villager'
import { pickedLanguage } from '../progress'
import { lineVoice, meaningOf, narrated, type FreeTalk, type Words } from '../scenes/scene'
import { soundIsBack } from '../sound'
import { useGame, type Talk } from '../store'
import { openVoice, say, voicesDone, type Voice } from '../voices'
import { newRun, sayNowYou, stopCoach, TOGETHER } from './coach'
import { skipTurn, takeFreeTurn } from './turn'

/** "Hmm" takes a second. If his answer comes this soon after the mic shuts, it is better to wait for it. */
const HMM_AFTER_MS = 500
const GIVE_UP_MS = 5_000
const MOST_LETTERS = 300

type Spoken = { words: Words; voice: Voice }
const ready = (words: Words): Spoken => ({ words, voice: narrated(words) })

let turn = 1
let silences = 0
/** What Dada ji said last. The child answers it, and can hear it again. */
let last: Spoken[] = []

const setTalk = (talk: Partial<Talk>) => useGame.setState((game) => ({ talk: { ...game.talk, ...talk } }))

/** Dada ji doubts the child, and they win him over in their own words. The mic is only open while no voice plays. */
export async function talk(story: FreeTalk) {
  turn = 1
  silences = 0
  last = [ready(story.opening)]
  const isOver = newRun()
  await voicesDone()
  if (!isOver()) await childSpeaks(story, { nowYou: true })
}

/** The child wants to hear what Dada ji said last. */
export const hearDadaJi = (story: FreeTalk) => childSpeaks(story, { again: last, nowYou: true })

type Before = {
  /** What Dada ji said, once more. */
  again?: Spoken[]
  /** What stands on the card. */
  card?: Words
  nowYou?: boolean
}

async function childSpeaks(story: FreeTalk, { again = [], card, nowYou }: Before = {}): Promise<void> {
  stopCoach()
  const isOver = newRun()
  setTalk({ dadaJi: 'waiting' })
  useGame.setState({ mic: 'off', said: false, help: false })
  if (!(await sayAll(again, isOver))) return
  useGame.setState({ aside: null })
  if (card) await say(lineVoice(card))
  if (isOver()) return
  if (nowYou) await sayNowYou()
  if (isOver()) return
  const asked = last.map(({ words }) => words.en).join(' ').replace(/[“”]/g, '')
  const thought = thinkAhead(asked, turn)
  const said = await takeFreeTurn(thought.hear)
  const answering = thought.finish(isOver() ? undefined : said)
  if (isOver() || said === undefined) return
  if (!said) return helpThem(story, isOver)

  silences = 0
  setTalk({ dadaJi: 'thinking', hint: null })
  useGame.setState({ aside: quoted(story.hmm), mic: 'off' })
  const isEarly = await Promise.race([answering.then(() => true), soundIsBack().then(() => wait(HMM_AFTER_MS)).then(() => false)])
  if (isOver()) return
  if (!isEarly) await say(story.hmm.voice)
  const answer = await answering
  if (isOver()) return

  last =
    'made' in answer
      ? [{ words: { voice: '', en: answer.made.en, meaning: answer.made.meaning }, voice: openVoice(answer.made.voice) }]
      : answer.recorded.flatMap((name) => story.recorded[name]).map(ready)
  const { answers, helpline } = useGame.getState().talk
  const inTrouble = 'recorded' in answer && answer.recorded.includes('soundsHard')
  setTalk({ dadaJi: 'talking', answers: answers + 1, helpline: helpline || inTrouble })
  if (!(await sayAll(last, isOver))) return
  if (answer.believes) return believe()
  turn++
  useGame.setState({ aside: null })
  return childSpeaks(story)
}

/** Each voice comes with its own words on screen. Gives false if something newer has started. */
async function sayAll(spoken: Spoken[], isOver: () => boolean) {
  for (const { words, voice } of spoken) {
    useGame.setState({ aside: quoted(words) })
    await say(voice)
    if (isOver()) return false
  }
  return true
}

const quoted = (words: Words): Words => ({
  voice: words.voice,
  told: words.told,
  en: `“${words.en}”`,
  meaning: `“${meaningOf(words, pickedLanguage())}”`,
})

/** Quiet once: something they can say. Quiet twice: they say it together, and he believes them. */
async function helpThem(story: FreeTalk, isOver: () => boolean) {
  silences++
  const isFirst = silences === 1
  const kind = isFirst ? story.stuck : TOGETHER
  useGame.setState({ aside: kind, mic: 'off' })
  await say(narrated(kind))
  if (isOver()) return
  setTalk({ hint: story.line })
  useGame.setState({ aside: null })
  if (isFirst) return childSpeaks(story, { card: story.line, nowYou: true })

  useGame.setState({ mic: 'together' })
  await say(lineVoice(story.line))
  if (!isOver()) believe()
}

function believe() {
  setTalk({ dadaJi: 'waiting' })
  useGame.setState({ aside: null })
  skipTurn('')
}

/** Asks for his answer as soon as the child pauses, so it is nearly here when the mic shuts. If they go on, he thinks again. */
function thinkAhead(asked: string, turn: number) {
  let isAwake = false
  let early: { said: string; answer: Promise<Answer>; stop: AbortController } | undefined
  const ask = (said: string) => {
    const stop = new AbortController()
    early = { said, stop, answer: askDadaJi(said, asked, turn, stop.signal) }
    return early.answer
  }
  const forget = () => {
    early?.stop.abort()
    early = undefined
  }
  return {
    hear(words: string, isFinal: boolean) {
      if (!isAwake) wakeConnection()
      isAwake = true
      if (early?.said === words) return
      forget()
      if (isFinal && words) ask(words)
    },
    /** The mic is shut. Gives his answer to exactly these words. */
    finish(said = ''): Promise<Answer> {
      if (early?.said === said) return early.answer
      forget()
      return said ? ask(said) : NEVER
    },
  }
}
const NEVER = new Promise<Answer>(() => {})
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** On a phone the first question was 0.4 s late, most likely from connecting again. So connect while the child still speaks. */
const wakeConnection = () => void fetch('/', { method: 'HEAD', cache: 'no-store' }).catch(() => {})

/** Asks the server. If that fails he has the same ready-made answer the server would give. */
async function askDadaJi(said: string, asked: string, turn: number, stopped: AbortSignal): Promise<Answer> {
  try {
    const response = await fetch('/villager', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ said: said.slice(0, MOST_LETTERS), asked: asked.slice(0, MOST_LETTERS), turn, language: pickedLanguage() }),
      signal: AbortSignal.any([stopped, AbortSignal.timeout(GIVE_UP_MS)]),
    })
    if (!response.ok) throw new Error(`${response.status}`)
    return await response.json()
  } catch (problem) {
    if (!stopped.aborted) console.warn('no answer:', problem)
    const line: Recorded = turn === 1 ? 'tellMore' : 'yourFace'
    return { believes: turn > 1, recorded: [line] }
  }
}
