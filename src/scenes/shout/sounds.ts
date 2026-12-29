import { bell, dholHigh, dholLow, hiss, note } from '../../sound'
import { say } from '../../voices'
import { narrated } from '../scene'
import { T } from './timeline'
import { captions, laugh } from './words'

const TIMED: { at: number; play: () => void }[] = [
  { at: 0.4, play: () => void say(narrated(captions.intro)) },
  { at: 2.6, play: () => hiss({ from: 700, to: 260, length: 0.9, volume: 0.1 }) }, // he sighs
  { at: T.idea, play: () => [659, 880, 1175].forEach((pitch, i) => bell(pitch, 0.13, i * 0.09)) },
  { at: T.idea + 0.45, play: () => void say(narrated(captions.idea)) },
  { at: T.run + 0.5, play: () => void say(narrated(captions.coming)) },
  { at: T.wolf + 0.2, play: () => void say(narrated(captions.wolf)) },
  { at: T.follow, play: () => hiss({ from: 500, to: 1900, length: 1.1, volume: 0.3 }) },
  {
    at: T.village + 0.15, // the villagers jump
    play() {
      note({ from: 300, to: 620, length: 0.18, volume: 0.2 }, 'triangle')
      note({ from: 340, to: 700, length: 0.18, volume: 0.16, delay: 0.13 }, 'triangle')
    },
  },
  { at: T.laugh, play: () => void say(laugh) },
  {
    at: T.wolf + 0.3,
    play() {
      note({ from: 92, to: 74, length: 2.6, volume: 0.34 })
      note({ from: 138, to: 110, length: 2.6, volume: 0.12 }, 'triangle')
    },
  },
]

// Dhol for the run. D: loud low side, d: soft low side, t: high side.
const PATTERN = 'D.tdD.t.D.tdD.tt'
const BEAT = 0.17
const DRUMS = { from: T.village + 0.85, to: T.arrive + 1.2 }

function playDrums(before: number, t: number) {
  if (t < DRUMS.from || t > DRUMS.to) return
  const beat = Math.floor((t - DRUMS.from) / BEAT)
  if (beat === Math.floor((before - DRUMS.from) / BEAT)) return
  const volume = Math.min(1, 0.55 + (t - DRUMS.from) * 0.12)
  const stroke = PATTERN[beat % PATTERN.length]
  if (stroke === 'D') dholLow(volume)
  if (stroke === 'd') dholLow(volume * 0.45)
  if (stroke === 't') dholHigh(volume * 0.8)
  if (beat % 2) hiss({ from: 180, length: 0.07, volume: 0.1 }) // feet
}

export function playShoutSounds(before: number, t: number) {
  for (const { at, play } of TIMED) if (before < at && t >= at) play()
  playDrums(before, t)
}
