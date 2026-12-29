import { pose } from '../cast/gestures'
import type { Rig } from '../cast/rig'
import { clamp, smooth } from '../math'
import { voiceLoudness } from '../sound'
import { SIDES } from './callOut'

/** Where each villager stands on the hill, in a half circle in front of the boy. */
export const CROWD_SPOTS = [
  { x: 0.75, z: -4.3 },
  { x: -1, z: -3.9 },
  { x: 1.95, z: -3.7 },
  { x: -2.15, z: -4.5 },
  { x: 0, z: -5.4 },
  { x: 2.9, z: -4.8 },
  { x: -3, z: -3.3 },
  { x: 1.35, z: -5.5 },
]

/** How far the mouth is open of the one who speaks now. It follows the voice, so it is shut in every pause and stops with it. */
export function lips() {
  const loud = voiceLoudness()
  return loud > 0.04 ? 0.15 + loud * 0.75 : 0
}

/** Turns from one angle to another the short way round. */
export function turnTo(from: number, to: number, k: number) {
  const full = Math.PI * 2
  const gap = ((((to - from + Math.PI) % full) + full) % full) - Math.PI
  return from + gap * k
}
export const angleTo = (x: number, z: number) => Math.atan2(x, z)

/** Keeps the villagers side by side on the path, and out of step. */
export const laneOf = (i: number) => ((i % 3) - 1) * 0.95 + Math.sin(i * 7) * 0.18
export const clipOffset = (i: number) => (i * 0.23) % 1

/** One slow nod. `since` is the time since it starts, in seconds. */
export const nod = (person: Rig, since: number) => person.turnHead(0, Math.sin(clamp(since / 0.7) * Math.PI) * 0.22)

/** The hands meet once in front of the chest, stay together a moment and go down again. */
export function clapOnce(person: Rig, since: number) {
  const size = person.person.height ?? 1
  const raised = smooth(0, 0.35, since) * (1 - smooth(1.5, 2, since))
  const apart = 0.2 * (1 - smooth(0.35, 0.55, since))
  const isBoy = person.person.kind === 'boy' // his arms are short
  for (const { side } of SIDES) {
    pose(person, side, {
      at: [0.035 * size + apart * size, 1.22 * size, isBoy ? 0.19 : 0.35], elbow: [1.3, 0.8 * size, 0.1], fingers: [0, 0.6, 0.8], palm: [-1, 0, 0], curl: 0,
    }, raised)
  }
}

/** The hands lie on the outside of the hips, with the fingers to the front. */
export function handsOnHips(villager: Rig, amount: number) {
  const { height = 1, width = 1.08 } = villager.person
  const wide = (height * width) / 1.08
  for (const { side } of SIDES) {
    pose(villager, side, {
      at: [0.265 * wide, 1.05 * height, -0.02], elbow: [1.2, 1.1 * height, -0.45], fingers: [-0.14, -0.35, 0.92], palm: [-1, 0, -0.1], curl: 0.2,
    }, amount)
  }
}
