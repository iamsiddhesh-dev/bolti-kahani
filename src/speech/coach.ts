import type { Line, Words } from '../scenes/scene'
import { useGame } from '../store'
import { hush, say, voicesDone } from '../voices'
import { endTurn, skipTurn, takeTurn } from './turn'

export const NOW_YOU = 'now-you'
export const TOGETHER: Words = { voice: 'together', en: 'Let’s say it together!', hi: 'चलो, साथ में बोलते हैं!' }
export const COACH_VOICES = [NOW_YOU, TOGETHER.voice]

let run = 0
let misses = 0

/**
 * The narrator says the line, then the child does. After one miss the narrator helps. After two
 * they say it together and the story goes on. The mic is only open while no voice plays.
 */
export async function coach(line: Line) {
  misses = 0
  const isOver = newRun()
  await voicesDone()
  if (!isOver()) await ask(line, [line.hindiVoice, line.voice, NOW_YOU])
}

/** Marks the start of something new. What it gives back says if something newer has started since. */
export function newRun() {
  const mine = ++run
  return () => mine !== run
}

/** The child wants to hear only the line. */
export const hearLine = (line: Line) => ask(line, [line.voice, NOW_YOU])

/** The child wants to hear all of it, from the story's last words. */
export const hearAgain = (line: Line) => ask(line, [...line.before, line.hindiVoice, line.voice, NOW_YOU])

export function stopCoach() {
  run++
  endTurn()
  hush()
  useGame.setState({ aside: null })
}

async function ask(line: Line, voices: string[]): Promise<void> {
  stopCoach()
  const isOver = newRun()
  useGame.setState({ mic: 'off', lit: [], said: false, help: false })
  await say(...voices)
  if (isOver()) return
  const missed = await takeTurn(line.en)
  if (isOver() || !missed) return

  misses++
  const isFirst = misses === 1
  const aside = isFirst ? line.stuck : TOGETHER
  useGame.setState({ aside, mic: 'off', lit: [] })
  await say(aside.voice)
  if (isOver()) return
  if (isFirst) return hearLine(line)

  useGame.setState({ aside: null, mic: 'together' })
  await say(line.voice)
  if (!isOver()) skipTurn(line.en)
}
