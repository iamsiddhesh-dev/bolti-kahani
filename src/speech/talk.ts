import type { Answer, Recorded } from '../../server/villager'
import type { FreeTalk, Words } from '../scenes/scene'
import { soundIsBack } from '../sound'
import { useGame, type Talk } from '../store'
import { openVoice, say, voicesDone, type Voice } from '../voices'
import { newRun, NOW_YOU, stopCoach, TOGETHER } from './coach'
import { skipTurn, takeFreeTurn } from './turn'

/** Shorter than for a line, so he answers sooner. */
const PATIENCE = { quietMs: 1_500, longestMs: 16_000 }
const GIVE_UP_MS = 5_000
const MOST_LETTERS = 300

type Spoken = { words: Words; voice: Voice }
const ready = (words: Words): Spoken => ({ words, voice: words.voice })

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
  if (!isOver()) await childSpeaks(story, [story.hindiVoice, NOW_YOU])
}

/** The child wants to hear what Dada ji said last. */
export const hearDadaJi = (story: FreeTalk) => childSpeaks(story, [...last.map(({ voice }) => voice), NOW_YOU])

async function childSpeaks(story: FreeTalk, first: Voice[]): Promise<void> {
  stopCoach()
  const isOver = newRun()
  setTalk({ dadaJi: 'waiting' })
  useGame.setState({ mic: 'off', said: false, help: false })
  await say(...first)
  if (isOver()) return
  const said = await takeFreeTurn(PATIENCE)
  if (isOver() || said === undefined) return
  if (!said) return helpThem(story, isOver)

  silences = 0
  setTalk({ dadaJi: 'thinking', hint: null })
  useGame.setState({ aside: quoted(story.hmm), mic: 'off' })
  const asked = last.map(({ words }) => words.en).join(' ')
  const answering = askDadaJi(said, asked, turn)
  // On Android his answer can be here before sound is back. Then there is no need for "Hmm".
  const isEarly = await Promise.race([answering.then(() => true), soundIsBack().then(() => false)])
  if (isOver()) return
  if (!isEarly) await say(story.hmm.voice)
  const answer = await answering
  if (isOver()) return

  last =
    'made' in answer
      ? [{ words: { voice: '', en: answer.made.en, hi: answer.made.hi }, voice: openVoice(answer.made.voice) }]
      : answer.recorded.flatMap((name) => story.recorded[name]).map(ready)
  const { answers, helpline } = useGame.getState().talk
  const inTrouble = 'recorded' in answer && answer.recorded.includes('soundsHard')
  setTalk({ dadaJi: 'talking', answers: answers + 1, helpline: helpline || inTrouble })
  for (const { words, voice } of last) {
    useGame.setState({ aside: quoted(words) })
    await say(voice)
    if (isOver()) return
  }
  if (answer.believes) return believe()
  turn++
  useGame.setState({ aside: null })
  return childSpeaks(story, [])
}

const quoted = ({ voice, en, hi }: Words): Words => ({ voice, en: `“${en}”`, hi: `“${hi}”` })

/** Quiet once: something they can say. Quiet twice: they say it together, and he believes them. */
async function helpThem(story: FreeTalk, isOver: () => boolean) {
  silences++
  const isFirst = silences === 1
  const kind = isFirst ? story.stuck : TOGETHER
  useGame.setState({ aside: kind, mic: 'off' })
  await say(kind.voice)
  if (isOver()) return
  setTalk({ hint: story.line })
  useGame.setState({ aside: null })
  if (isFirst) return childSpeaks(story, [story.line.voice, NOW_YOU])

  useGame.setState({ mic: 'together' })
  await say(story.line.voice)
  if (!isOver()) believe()
}

function believe() {
  setTalk({ dadaJi: 'waiting' })
  useGame.setState({ aside: null })
  skipTurn('')
}

/** Asks the server. If that fails he has the same ready-made answer the server would give. */
async function askDadaJi(said: string, asked: string, turn: number): Promise<Answer> {
  try {
    const response = await fetch('/villager', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ said: said.slice(0, MOST_LETTERS), asked: asked.slice(0, MOST_LETTERS), turn }),
      signal: AbortSignal.timeout(GIVE_UP_MS),
    })
    if (!response.ok) throw new Error(`${response.status}`)
    return await response.json()
  } catch (problem) {
    console.warn('no answer:', problem)
    const line: Recorded = turn === 1 ? 'tellMore' : 'yourFace'
    return { believes: turn > 1, recorded: [line] }
  }
}
