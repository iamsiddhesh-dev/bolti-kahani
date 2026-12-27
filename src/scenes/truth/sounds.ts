import { hiss, note } from '../../sound'
import { say } from '../../voices'
import { narrated } from '../scene'
import { T } from './timeline'
import { captions } from './words'

const plink = (pitch: number, delay = 0) =>
  note({ from: pitch, to: pitch * 1.25, length: 0.1, volume: 0.13, delay }, 'triangle')
const rustle = () => {
  for (let i = 0; i < 5; i++) hiss({ from: 2600 - i * 200, length: 0.09, volume: 0.16, delay: i * 0.12 })
}

const TIMED: { at: number; play: () => void }[] = [
  { at: 0.8, play: () => plink(420) },
  { at: 1.05, play: () => plink(620) }, // the sheep is surprised
  { at: T.tree + 0.15, play: () => plink(380) },
  { at: T.tree + 0.85, play: () => plink(480) },
  { at: T.ask + 0.1, play: () => void say(narrated(captions.ask)) },
  { at: T.truth + 0.1, play: () => void say(narrated(captions.truth)) },
  {
    at: T.gasp + 0.05,
    play() {
      hiss({ from: 700, to: 1800, length: 0.35, volume: 0.22 })
      note({ from: 330, to: 520, length: 0.2, volume: 0.14 }, 'triangle')
    },
  },
  { at: T.ran, play: () => void say(narrated(captions.ran)) },
  { at: T.tea, play: () => void say(narrated(captions.tea)) },
  { at: T.leave + 0.4, play: () => void say(narrated(captions.leave)) },
  { at: T.alone - 0.1, play: () => hiss({ from: 420, to: 260, length: 3.4, volume: 0.12 }) }, // wind
  { at: T.rustle, play: rustle },
  { at: T.rustle + 1.3, play: rustle },
]

const STEP = 0.27
export function playTruthSounds(before: number, t: number) {
  for (const { at, play } of TIMED) if (before < at && t >= at) play()
  const isWalking = t > T.leave + 0.3 && t < T.alone
  if (isWalking && Math.floor(t / STEP) !== Math.floor(before / STEP)) hiss({ from: 190, length: 0.06, volume: 0.09 })
}
