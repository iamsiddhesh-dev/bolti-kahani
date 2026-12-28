import { playAt, shine, speakAt, splash } from '../../pond/sounds'
import { bell, dholHigh, dholLow } from '../../sound'
import { T } from './timeline'
import { captions } from './words'

const playTimed = playAt([
  { at: T.rise, play: shine },
  { at: T.rise + 0.4, play: () => splash(0.7) },
  speakAt(T.ask, captions.ask),
  speakAt(T.old, captions.old),
  { at: T.all, play: shine },
  { at: T.all + 0.3, play: () => splash(0.8) },
  speakAt(T.truth, captions.truth),
  speakAt(T.home + 0.2, captions.home),
  speakAt(T.bye + 0.2, captions.bye),
  { at: T.end - 0.7, play: () => [659, 784, 1047].forEach((pitch, i) => bell(pitch, 0.15, i * 0.12)) },
])

/** Dhol while he walks home. */
export function playMineSounds(before: number, t: number) {
  playTimed(before, t)
  const beat = Math.floor(t * 4)
  if (t < T.home || t > T.end - 0.8 || beat === Math.floor(before * 4)) return
  if (beat % 4 === 0) dholLow(0.2)
  else dholHigh(0.13)
}
