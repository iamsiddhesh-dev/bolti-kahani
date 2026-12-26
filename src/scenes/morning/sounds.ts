import { bell, hiss, note } from '../../sound'
import { say } from '../../voices'
import { voicesOf, type Words } from '../scene'
import { T } from './timeline'
import { captions } from './words'

const inBoth = (words: Words) => void say(...voicesOf(words))

const TIMED: { at: number; play: () => void }[] = [
  { at: T.village, play: () => inBoth(captions.village) },
  { at: T.everyDay, play: () => inBoth(captions.everyDay) },
  { at: T.you, play: () => inBoth(captions.you) },
  { at: T.far, play: () => inBoth(captions.far) },
  { at: T.after + 0.2, play: () => inBoth(captions.after) }, // the end of the child's turn stops all voices, so not before
  { at: T.alone, play: () => inBoth(captions.alone) },
  { at: T.follow, play: () => hiss({ from: 500, to: 1900, length: 1.1, volume: 0.26 }) },
  // The last sheep wakes up with a jump.
  { at: T.wake, play: () => note({ from: 420, to: 840, length: 0.16, volume: 0.16 }, 'triangle') },
  { at: T.yawn, play: () => note({ from: 330, to: 175, length: 1.5, volume: 0.07 }, 'triangle') },
]

const crossed = (before: number, t: number, perSecond: number) =>
  Math.floor(t * perSecond) !== Math.floor(before * perSecond)

/** The bells on their collars, softly. More when they trot. */
function ringBells(before: number, t: number) {
  const trotting = t > T.follow + 0.9 && t < T.nap + 0.4
  const walking = t < T.far
  if (trotting ? !crossed(before, t, 5) : !walking || !crossed(before, t, 1.1)) return
  const step = Math.floor(t * 5)
  bell(1480 + ((step * 7) % 5) * 130, trotting ? 0.05 : 0.022)
}

export function playMorningSounds(before: number, t: number) {
  for (const { at, play } of TIMED) if (before < at && t >= at) play()
  ringBells(before, t)
}
