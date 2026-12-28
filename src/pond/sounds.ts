import { narrated, type Words } from '../scenes/scene'
import { bell, hiss, note } from '../sound'
import { say } from '../voices'

type Timed = { at: number; play: () => void }

/** Plays each sound of a list when its time comes. */
export const playAt = (sounds: Timed[]) => (before: number, t: number) => {
  for (const { at, play } of sounds) if (before < at && t >= at) play()
}
export const speakAt = (at: number, words: Words): Timed => ({ at, play: () => void say(narrated(words)) })

export function splash(power = 1) {
  hiss({ from: 500, to: 1900, length: 0.35, volume: 0.4 * power })
  hiss({ from: 1500, to: 380, length: 0.9, volume: 0.26 * power, delay: 0.12 })
  note({ from: 260, to: 70, length: 0.3, volume: 0.35 * power })
  // Drops fall back.
  for (const i of [0, 1, 2, 3]) note({ from: 700 + i * 130, to: 1100 + i * 160, length: 0.07, volume: 0.07 * power, delay: 0.55 + i * 0.13 })
}

/** Bells that go up: something wonderful comes. */
export const shine = () => [523, 659, 784, 988, 1175, 1319].forEach((pitch, i) => bell(pitch, 0.1, i * 0.13))
/** She is happy with the answer. */
export const wellDone = () => [784, 988, 1319].forEach((pitch, i) => bell(pitch, 0.13, i * 0.1))
/** She goes under the water. */
export const dive = () => {
  splash(0.6)
  note({ from: 620, to: 210, length: 0.5, volume: 0.09 }, 'triangle')
}
