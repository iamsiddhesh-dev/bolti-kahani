import { bell, dholHigh, dholLow, hiss, note } from '../../sound'
import { useGame } from '../../store'
import { clock, T } from './timeline'

const TIMED: { at: number; play: () => void }[] = [
  { at: T.follow, play: () => hiss({ from: 500, to: 1900, length: 1.1, volume: 0.3 }) },
  {
    at: T.village + 0.15, // the villagers jump
    play() {
      note({ from: 300, to: 620, length: 0.18, volume: 0.2 }, 'triangle')
      note({ from: 340, to: 700, length: 0.18, volume: 0.16, delay: 0.13 }, 'triangle')
    },
  },
  {
    at: T.laugh,
    play() {
      for (let i = 0; i < 4; i++) {
        note({ from: 520 - i * 30, to: 430 - i * 30, length: 0.11, volume: 0.13, delay: i * 0.16 }, 'triangle')
      }
    },
  },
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

let lastTime = 0
let last = useGame.getState()

export function playShoutSounds() {
  const game = useGame.getState()
  const wordsLit = game.lit.filter(Boolean).length
  if (game.mic === 'speak' && last.mic === 'ready') {
    bell(784, 0.26)
    bell(1175, 0.24, 0.11)
  }
  if (wordsLit > last.lit.filter(Boolean).length) {
    note({ from: 540 + wordsLit * 120, to: 580 + wordsLit * 125, length: 0.12, volume: 0.12 })
  }
  if (game.said && !last.said) [880, 1109, 1319].forEach((pitch, i) => bell(pitch, 0.2, i * 0.08))
  last = game

  const before = lastTime
  lastTime = clock.t
  const playing = clock.t > before && clock.t - before < 0.3
  if (!playing) return
  for (const { at, play } of TIMED) if (before < at && clock.t >= at) play()
  playDrums(before, clock.t)
}
