import type { Answer } from '../../server/character'
import type { Language } from '../languages'
import { pickedLanguage } from '../progress'
import { lineVoice, meaningOf, narrated, type FreeTalk, type Part, type Words } from '../scenes/scene'
import { soundIsBack } from '../sound'
import { useGame, type Talk } from '../store'
import { openVoice, say, voicesDone, type Voice } from '../voices'
import { newRun, sayNowYou, sayTogether, stopCoach } from './coach'
import { openHelpline } from './helpline'
import { skipTurn, takeFreeTurn } from './turn'

/** "Hmm" takes a second. If the answer comes this soon after the mic shuts, it is better to wait for it. */
const HMM_AFTER_MS = 500
const GIVE_UP_MS = 5_000
const MOST_LETTERS = 300
/** The server refuses more than these, and then nobody checks if the child is in trouble. */
const MOST_TURNS = 4
const MOST_TRIES = 2

type Spoken = { words: Words; voice: Voice }
const ready = (words: Words): Spoken => ({ words, voice: narrated(words) })

/** Which thing the child tells now. Each one starts with all of its help. */
let part = 0
/** How many times the child has spoken in this part, with the next one. */
let turn = 1
/** How many times the child was quiet, or said something that doesn't fit. More tries, more help. */
let tries = 0
/** What Dada ji or the fairy said last. The child answers it, and can hear it again. */
let last: Spoken[] = []
let asked = ''
/** What starts again if the child stops the story here and then keeps playing. */
let goOn: () => Promise<void> = async () => {}
export const goOnTalking = () => void goOn()

const setTalk = (talk: Partial<Talk>) => useGame.setState((game) => ({ talk: { ...game.talk, ...talk } }))

type Question = { said: string; asked: string; part: number; turn: number; tries: number; language: Language }

/** The child tells Dada ji or the fairy something in their own English words. The mic is only open while no voice plays. */
export async function talk(story: FreeTalk) {
  startPart(0)
  last = [ready(story.opening)]
  asked = englishOf(last)
  goOn = () => hearPartner(story)
  const isOver = newRun()
  await voicesDone()
  if (!isOver()) await childSpeaks(story, { nowYou: true })
}

function startPart(number: number) {
  part = number
  turn = 1
  tries = 0
}

/** The child wants to hear what was said last. */
export const hearPartner = (story: FreeTalk) => childSpeaks(story, { again: last, nowYou: true })

type Before = {
  /** What was said, once more. */
  again?: Spoken[]
  /** What stands on the card. */
  card?: Words
  nowYou?: boolean
}

async function childSpeaks(story: FreeTalk, { again = [], card, nowYou }: Before = {}): Promise<void> {
  stopCoach()
  goOn = () => hearPartner(story)
  const isOver = newRun()
  setTalk({ partner: 'waiting' })
  useGame.setState({ mic: 'off', said: false, help: false })
  if (!(await sayAll(again, isOver))) return
  useGame.setState({ aside: null })
  if (card) await say(lineVoice(card))
  if (isOver()) return
  if (nowYou) await sayNowYou()
  if (isOver()) return
  const answer = await answerToChild(story, isOver)
  if (!answer) {
    if (answer === undefined) return
    // The first help is for a child who already talks.
    tries = Math.max(tries + 1, 2)
    return helpThem(story)
  }
  const { answers, helpline } = useGame.getState().talk
  setTalk({ answers: answers + 1, helpline: helpline || isTrouble(answer) })
  return partnerAnswers(story, answer)
}

/** Opens the mic, and gets an answer to what the child says. Gives '' if they were quiet, and nothing if the mic failed or something newer has started. */
async function answerToChild(story: FreeTalk, isOver: () => boolean): Promise<Answer | '' | undefined> {
  const thought = thinkAhead(story, {
    asked,
    part: part + 1,
    turn: Math.min(turn, MOST_TURNS),
    tries: Math.min(tries, MOST_TRIES),
    language: pickedLanguage(),
  })
  const said = await takeFreeTurn(thought.hear)
  const answering = thought.finish(isOver() ? undefined : said)
  if (isOver() || said === undefined) return
  if (!said) return ''

  setTalk({ partner: 'thinking', hint: null })
  useGame.setState({ aside: quoted(story.hmm), mic: 'off' })
  const isEarly = await Promise.race([answering.then(() => true), soundIsBack().then(() => wait(HMM_AFTER_MS)).then(() => false)])
  if (isOver()) return
  if (!isEarly) await say(story.hmm.voice)
  const answer = await answering
  if (isOver()) return
  last =
    'made' in answer
      ? [{ words: { voice: '', en: answer.made.en, meaning: answer.made.meaning }, voice: openVoice(answer.made.voice) }]
      : answer.recorded.flatMap((name) => story.recorded[name] ?? []).map(ready)
  asked = englishOf(last)
  return answer
}

const isTrouble = (answer: Answer) => 'recorded' in answer && answer.recorded.includes('soundsHard')

async function partnerAnswers(story: FreeTalk, answer: Answer): Promise<void> {
  goOn = () => partnerAnswers(story, answer)
  const isOver = newRun()
  setTalk({ partner: 'talking' })
  if (!(await sayAll(last, isOver))) return
  if (isTrouble(answer)) {
    // The phone numbers come right after these words. The story waits until the child goes on.
    goOn = async () => finish()
    return openHelpline()
  }
  if (answer.believes) return finish()
  turn++
  useGame.setState({ aside: null })
  if (answer.fits) {
    // The answer has asked about the next thing already.
    if (part + 1 < story.parts.length) startPart(part + 1)
    return childSpeaks(story)
  }
  tries++
  return helpThem(story, 'made' in answer ? answer.made.say : undefined)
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

const englishOf = (spoken: Spoken[]) => spoken.map(({ words }) => words.en).join(' ').replace(/[“”]/g, '')

/** The first question comes from the story, and there it has its quotes already. */
const inQuotes = (text: string) => (text.startsWith('“') ? text : `“${text}”`)
const quoted = (words: Words): Words => ({
  voice: words.voice,
  told: words.told,
  en: inQuotes(words.en),
  meaning: inQuotes(meaningOf(words, pickedLanguage())),
})

/**
 * First Dada ji or the fairy has something they can say. `meant` is what the child just meant, in English, and it is said already.
 * Then the storyteller has something shorter. Then they say it together, and after that anything the child says is enough.
 */
async function helpThem(story: FreeTalk, meant?: string): Promise<void> {
  goOn = () => helpThem(story, meant)
  const isOver = newRun()
  const now = story.parts[part]
  if (tries === 1) {
    if (!meant) {
      const idea = ready(now.idea)
      if (last.every(({ words }) => words !== now.idea)) last = [...last, idea]
      if (!(await sayAll([idea], isOver))) return
    }
    setTalk({ hint: meant ? { voice: '', en: meant, meaning: '' } : now.ideaLine })
    return childSpeaks(story, { nowYou: true })
  }
  setTalk({ partner: 'waiting' })
  if (tries === 2) {
    useGame.setState({ aside: story.stuck, mic: 'off' })
    await say(narrated(story.stuck))
    if (isOver()) return
    setTalk({ hint: now.line })
    useGame.setState({ aside: null })
    return childSpeaks(story, { card: now.line, nowYou: true })
  }
  setTalk({ hint: now.line })
  // Any words are enough now. They still go to our server, because a child may tell of real trouble at any time.
  const answer = await sayTogether(lineVoice(now.line), () => answerToChild(story, isOver), isOver)
  if (isOver() || !answer) return
  if (isTrouble(answer)) {
    setTalk({ helpline: true })
    return partnerAnswers(story, answer)
  }
  const next: Part | undefined = story.parts[part + 1]
  if (!next?.ask) return finish()
  startPart(part + 1)
  last = [ready(next.ask)]
  asked = englishOf(last)
  goOn = () => hearPartner(story)
  setTalk({ hint: null, partner: 'talking' })
  if (await sayAll(last, isOver)) return childSpeaks(story, { nowYou: true })
}

function finish() {
  setTalk({ partner: 'waiting' })
  useGame.setState({ aside: null })
  skipTurn('')
}

/** Asks for the answer as soon as the child pauses, so it is nearly here when the mic shuts. If they go on, it asks again. */
function thinkAhead(story: FreeTalk, question: Omit<Question, 'said'>) {
  let isAwake = false
  let early: { said: string; answer: Promise<Answer>; stop: AbortController } | undefined
  const ask = (said: string) => {
    const stop = new AbortController()
    early = { said, stop, answer: askPartner(story, { ...question, said }, stop.signal) }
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
    /** The mic is shut. Gives the answer to exactly these words. */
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

/** Asks the server. If that fails, there is the same ready-made answer the server would give. */
async function askPartner({ path, offline }: FreeTalk, question: Question, stopped: AbortSignal): Promise<Answer> {
  const { said, asked } = question
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...question, said: said.slice(0, MOST_LETTERS), asked: asked.slice(0, MOST_LETTERS) }),
      // iPhones before iOS 17.4 don't have `any`. The server gives up by itself too.
      signal: AbortSignal.any?.([stopped, AbortSignal.timeout(GIVE_UP_MS)]) ?? stopped,
    })
    if (!response.ok) throw new Error(`${response.status}`)
    return await response.json()
  } catch (problem) {
    if (!stopped.aborted) console.warn('no answer:', problem)
    return offline(question)
  }
}
