import { playAt, shine, speakAt, splash, wellDone } from '../../pond/sounds'
import { bell, dholHigh, dholLow } from '../../sound'
import { FLIGHT, GAP, T } from './timeline'
import { captions } from './words'

/** An axe is in his hand. */
const caught = (pitch: number) => () => [pitch, pitch * 1.5].forEach((each, i) => bell(each, 0.14, i * 0.08))

const playTimed = playAt([
  { at: T.rise, play: shine },
  { at: T.rise + 0.4, play: () => splash(0.7) },
  speakAt(T.ask, captions.ask),
  speakAt(T.old, captions.old),
  { at: T.gold, play: shine },
  { at: T.gold + 0.3, play: () => splash(0.6) },
  speakAt(T.gold + 0.7, captions.gold),
  { at: T.silver, play: shine },
  { at: T.silver + 0.3, play: () => splash(0.6) },
  speakAt(T.silver + 0.7, captions.silver),
  speakAt(T.noLie + 0.3, captions.noLie),
  { at: T.honest, play: wellDone },
  speakAt(T.honest + 0.4, captions.honest),
  ...[523, 659, 784].map((pitch, i) => ({ at: T.give + i * GAP + FLIGHT, play: caught(pitch) })),
  speakAt(T.happy + 0.2, captions.happy),
  speakAt(T.bye + 0.3, captions.bye),
  { at: T.end - 0.7, play: () => [659, 784, 1047].forEach((pitch, i) => bell(pitch, 0.15, i * 0.12)) },
])

/** Dhol from when he has all three. */
export function playMineSounds(before: number, t: number) {
  playTimed(before, t)
  const beat = Math.floor(t * 4)
  if (t < T.happy || t > T.end - 0.8 || beat === Math.floor(before * 4)) return
  if (beat % 4 === 0) dholLow(0.2)
  else dholHigh(0.13)
}
