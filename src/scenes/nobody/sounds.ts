import { hiss, note } from '../../sound'
import { say } from '../../voices'
import { narrated } from '../scene'
import { T } from './timeline'
import { captions } from './words'

const wind = (length: number) => hiss({ from: 460, to: 240, length, volume: 0.13 })

const TIMED: { at: number; play: () => void }[] = [
  {
    at: 0.05,
    play() {
      for (let i = 0; i < 6; i++) hiss({ from: 2600 - i * 200, length: 0.09, volume: 0.15, delay: i * 0.13 })
      note({ from: 92, to: 74, length: 2.4, volume: 0.3 })
      note({ from: 138, to: 110, length: 2.4, volume: 0.1 }, 'triangle')
    },
  },
  { at: 0.5, play: () => void say(narrated(captions.start)) },
  { at: T.see + 0.35, play: () => note({ from: 420, to: 900, length: 0.22, volume: 0.16 }, 'triangle') },
  { at: T.follow, play: () => hiss({ from: 500, to: 1900, length: 1.1, volume: 0.3 }) },
  { at: T.village + 0.1, play: () => note({ from: 300, to: 360, length: 0.16, volume: 0.13 }, 'triangle') },
  { at: T.ask, play: () => void say(narrated(captions.ask)) },
  { at: T.joke, play: () => void say(narrated(captions.joke)) },
  // No drums this time. Two sinking notes, then only wind.
  {
    at: T.back + 1.2,
    play() {
      note({ from: 330, to: 294, length: 0.4, volume: 0.12 }, 'triangle')
      note({ from: 262, to: 220, length: 0.7, volume: 0.12, delay: 0.4 }, 'triangle')
    },
  },
  { at: T.quiet, play: () => wind(3.6) },
  { at: T.quiet + 0.5, play: () => void say(narrated(captions.quiet)) },
  { at: T.quiet + 3.4, play: () => wind(3.6) },
]

export function playNobodySounds(before: number, t: number) {
  for (const { at, play } of TIMED) if (before < at && t >= at) play()
  const running = t > T.go + 1.5 && t < T.end - 0.3
  if (running && Math.floor(t * 6) !== Math.floor(before * 6)) hiss({ from: 180, length: 0.07, volume: 0.12 })
}
