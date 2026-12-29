import { lineVoice, narrated, promptOf, type Line, type Words } from '../scenes/scene'
import { useGame } from '../store'
import { hush, say, voicesDone } from '../voices'
import { endTurn, takeTurn, waitForChild } from './turn'

export const NOW_YOU: Words = { voice: 'now-you', told: true, en: 'Now you!' }
export const TOGETHER: Words = { voice: 'together', told: true, en: 'Let’s say it together!' }
export const coachVoices = () => [NOW_YOU, TOGETHER].map(narrated)

let run = 0
let misses = 0

/**
 * The narrator says the line, then the child does. After one miss the narrator helps. After two
 * they say it together, and then anything the child says is enough. The mic is only open while no voice plays.
 * Every voice has its own words on screen: in the caption, on the line's card, or under the flower.
 */
export async function coach(line: Line) {
  misses = 0
  const isOver = newRun()
  await voicesDone()
  if (!isOver()) await ask(line, line.isKnown ? [] : promptOf(line))
}

/** Marks the start of something new. What it gives back says if something newer has started since. */
export function newRun() {
  const mine = ++run
  return () => mine !== run
}

/** The child wants to hear only the line. */
export const hearLine = (line: Line) => ask(line, [lineVoice(line)])

/** The child wants to hear all of it, from the story's last words. */
export const hearAgain = (line: Line) => ask(line, promptOf(line), line.before)

export function stopCoach() {
  run++
  endTurn()
  hush()
  useGame.setState({ aside: null })
}

/** The flower says it too. */
export function sayNowYou() {
  useGame.setState({ mic: 'next' })
  return say(narrated(NOW_YOU))
}

/** Also in the words for yes that a child may use at home, as Sarvam writes them in English or in their own letters. */
const YES = /(?<!\p{L}|\p{M})(?:yes|yeah|yep|haa?n?|ho|हाँ|हां|हो|होय)(?!\p{L}|\p{M})/iu
const NO = /(?<!\p{L}|\p{M})(?:no|not|na|nahi+n?|नहीं|नाही|ना)(?!\p{L}|\p{M})/iu
const saysYes = (heard: string) => !NO.test(heard) && (YES.test(heard) || /\bmine\b/i.test(heard))

async function ask(line: Line, prompt: string[], before: Words[] = []): Promise<void> {
  stopCoach()
  const isOver = newRun()
  useGame.setState({ mic: 'off', lit: [], said: false, help: false })
  for (const words of before) {
    useGame.setState({ aside: words })
    await say(narrated(words))
    if (isOver()) return
  }
  useGame.setState({ aside: null })
  await say(...prompt)
  if (isOver()) return
  await sayNowYou()
  if (isOver()) return
  const heard = await takeTurn(line.en)
  if (isOver() || heard === undefined) return

  misses++
  const isFirst = misses === 1
  const first = line.afterYes && saysYes(heard) ? line.afterYes : line.stuck
  if (!isFirst) {
    await sayTogether(lineVoice(line), () => takeTurn(line.en, true), isOver)
    return
  }
  useGame.setState({ aside: first, mic: 'off', lit: [] })
  await say(narrated(first))
  if (!isOver()) return hearLine(line)
}

/** She invites a quiet child this many times. */
const INVITES = 2

/**
 * The last help. She says it with them, and then the mic opens once more. The story only moves when they speak, so a child who
 * is still quiet is invited once more, and then the story waits. Gives what `takeWords` gave, if that was not silence.
 */
export async function sayTogether<Heard>(voice: string, takeWords: () => Promise<Heard | ''>, isOver: () => boolean) {
  for (let i = 0; i < INVITES; i++) {
    useGame.setState({ aside: TOGETHER, mic: 'off', lit: [] })
    await say(narrated(TOGETHER))
    if (isOver()) return
    useGame.setState({ aside: null, mic: 'together' })
    await say(voice)
    if (isOver()) return
    await sayNowYou()
    if (isOver()) return
    const words = await takeWords()
    if (isOver() || words !== '') return words
  }
  waitForChild()
}
