import { bell, dholHigh, dholLow, hiss, note } from '../../sound'
import { say } from '../../voices'
import { narrated } from '../scene'
import { T } from './timeline'
import { captions } from './words'

const TIMED: { at: number; play: () => void }[] = [
  { at: 0.4, play: () => void say(narrated(captions.start)) },
  // He slides to a stop.
  { at: T.stop - 0.25, play: () => hiss({ from: 900, to: 300, length: 0.4, volume: 0.22 }) },
  { at: T.again, play: () => void say(narrated(captions.again)) },
  { at: T.tell, play: () => void say(narrated(captions.tell)) },
  { at: T.believe, play: () => void say(narrated(captions.believe)) },
  { at: T.go, play: () => void say(narrated(captions.go)) },
  { at: T.go + 1.4, play: () => note({ from: 392, to: 784, length: 0.35, volume: 0.14 }, 'triangle') },
  { at: T.done, play: () => void say(narrated(captions.done)) },
  { at: T.done + 0.1, play: () => [659, 784, 1047].forEach((pitch, i) => bell(pitch, 0.13, i * 0.1)) },
]

const crossed = (before: number, t: number, perSecond: number) =>
  Math.floor(t * perSecond) !== Math.floor(before * perSecond)

export function playDoubtSounds(before: number, t: number) {
  for (const { at, play } of TIMED) if (before < at && t >= at) play()
  const boyRuns = t < T.stop - 0.2
  if ((boyRuns || t > T.run) && crossed(before, t, 6)) hiss({ from: 180, length: 0.07, volume: 0.1 })
  // Dhol as they set off.
  if (t > T.run && t < T.end - 0.3 && crossed(before, t, 6)) {
    if (Math.floor(t * 6) % 3 === 0) dholLow(0.3)
    else dholHigh(0.24)
  }
}
