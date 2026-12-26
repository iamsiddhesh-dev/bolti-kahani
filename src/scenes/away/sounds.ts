import { bell, dholHigh, dholLow, hiss, note } from '../../sound'
import { say } from '../../voices'
import { T } from './timeline'
import { captions } from './words'

const TIMED: { at: number; play: () => void }[] = [
  { at: 0.2, play: () => void say(captions.bridge.voice) },
  // A low growl.
  { at: T.hill + 0.05, play: () => note({ from: 92, to: 74, length: 1.2, volume: 0.25 }) },
  { at: T.hill + 0.4, play: () => void say(captions.start.voice) },
  { at: T.heard + 0.6, play: () => hiss({ from: 600, to: 2200, length: 0.4, volume: 0.3 }) },
  // He yelps.
  { at: T.hit, play: () => note({ from: 620, to: 1240, length: 0.28, volume: 0.22 }, 'triangle') },
  {
    at: T.trip,
    play() {
      note({ from: 900, to: 260, length: 0.6, volume: 0.16 }, 'triangle')
      dholLow(0.4)
    },
  },
  {
    at: T.trip + 0.62,
    play() {
      dholLow(1)
      hiss({ from: 700, to: 250, length: 0.35, volume: 0.3 })
      for (const i of [0, 1, 2, 3]) bell(1400 + (i % 2) * 260, 0.07, 0.3 + i * 0.2)
    },
  },
  { at: T.up + 0.3, play: () => note({ from: 700, to: 1100, length: 0.16, volume: 0.16 }, 'triangle') },
  {
    at: T.gone,
    play: () => [523, 659, 784, 1047].forEach((pitch, i) => bell(pitch, 0.16, i * 0.1)),
  },
  { at: T.gone + 0.15, play: () => void say(captions.gone.voice) },
  { at: T.well, play: () => void say(captions.well.voice) },
  { at: T.tea, play: () => void say(captions.tea.voice) },
  { at: T.safe + 0.3, play: () => void say(captions.safe.voice) },
  { at: T.bye + 0.2, play: () => void say(captions.bye.voice) },
  { at: T.end - 0.7, play: () => [659, 784, 1047].forEach((pitch, i) => bell(pitch, 0.15, i * 0.12)) },
]

const crossed = (before: number, t: number, perSecond: number) =>
  Math.floor(t * perSecond) !== Math.floor(before * perSecond)

export function playAwaySounds(before: number, t: number) {
  for (const { at, play } of TIMED) if (before < at && t >= at) play()
  const boyRuns = t < T.hill - 0.1
  const wolfRuns = (t > T.run && t < T.trip) || (t > T.up + 0.4 && t < T.gone)
  if (boyRuns && crossed(before, t, 6)) hiss({ from: 180, length: 0.07, volume: 0.1 })
  if (wolfRuns && crossed(before, t, 9)) hiss({ from: 240, length: 0.06, volume: 0.2 })
  // Dhol while they cheer.
  if (t > T.gone && t < T.well - 0.4 && crossed(before, t, 6)) {
    if (Math.floor(t * 6) % 3 === 0) dholLow(0.35)
    else dholHigh(0.3)
  }
}
