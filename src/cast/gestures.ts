import { Vector3 } from 'three'
import type { Rig } from './rig'

type Point = [number, number, number]
/** One hand, written for the left side. The right one is its mirror picture. */
type Hand = {
  /** Where the wrist is, in metres in the person's own space. */
  at: Point
  /** Where the elbow points to. */
  elbow: Point
  fingers: Point
  palm: Point
  /** 0 is a flat hand and 1 a fist. */
  curl?: number
}

export const SIDES = [
  { arm: 'ArmL', side: 1 },
  { arm: 'ArmR', side: -1 },
] as const

/** Moves one arm and turns its hand. An arm alone would leave the fingers pointing wherever the elbow sends them. */
export function pose(person: Rig, side: 1 | -1, { at, elbow, fingers, palm, curl = 0.12 }: Hand, amount: number) {
  if (amount <= 0.001) return
  const arm = side > 0 ? 'ArmL' : 'ArmR'
  const mirrored = ([x, y, z]: Point) => new Vector3(x * side, y, z)
  const along = mirrored(fingers).normalize()
  const flat = mirrored(palm)
  flat.addScaledVector(along, -flat.dot(along)).normalize()
  person.reach(arm, mirrored(at), mirrored(elbow), amount)
  person.turnHand(arm, along, flat, amount)
  person.curl(side, curl, amount)
}

const both = (person: Rig, hand: Hand, amount: number) => {
  for (const { side } of SIDES) pose(person, side, hand, amount)
}

/*
 * The boy's own gestures. His head is big and his arms are short, so he can't share them with the villagers:
 * his shoulders are 0.85 high, his mouth is at 1, and a hand gets no further than 0.24 from the shoulder.
 */

/** Hands beside his mouth, to call far. */
export const callFar = (boy: Rig, amount: number) =>
  both(boy, { at: [0.128, 0.895, 0.18], elbow: [1.2, 0.35, 0.1], fingers: [-0.12, 0.93, 0.34], palm: [-0.94, 0, -0.3], curl: 0.16 }, amount)

/** Hands on his cheeks: oh no! */
export const holdCheeks = (boy: Rig, amount: number, up = 0) =>
  both(boy, { at: [0.158, 0.9 + up, 0.13], elbow: [1.1, 0.3, 0.1], fingers: [-0.1, 0.97, 0.2], palm: [-0.95, -0.1, -0.2], curl: 0.1 }, amount)

/** Hands together: please. */
export const beg = (boy: Rig, amount: number) =>
  both(boy, { at: [0.021, 0.745, 0.185], elbow: [1.1, 0.45, 0], fingers: [-0.02, 0.92, 0.38], palm: [-1, 0, 0], curl: 0 }, amount)

/** Open hands: look, or sorry. `up` lifts them and `wide` takes them apart, in metres. */
export const openHands = (boy: Rig, amount: number, up = 0, wide = 0) =>
  both(boy, { at: [0.18 + wide, 0.71 + up, 0.17], elbow: [1, 0.35, -0.3], fingers: [0.42, 0.3, 0.85], palm: [-0.15, 0.95, -0.2] }, amount)

/** Laughing, with both hands on his belly. */
export function holdBelly(boy: Rig, amount: number) {
  for (const { side } of SIDES) {
    // One is a little higher, so the fingers don't go through each other.
    const at: Point = [0.135, 0.655 + side * 0.025, 0.105]
    pose(boy, side, { at, elbow: [1.1, 0.5, -0.25], fingers: [-0.95, -0.05, 0.28], palm: [-0.28, 0, -0.95] }, amount)
  }
}

/** Fists on his hips, to be brave. */
export const fistsOnHips = (boy: Rig, amount: number) =>
  both(boy, { at: [0.165, 0.66, 0.02], elbow: [1.2, 0.72, -0.4], fingers: [-0.3, -0.5, 0.81], palm: [-0.95, 0, -0.3], curl: 0.9 }, amount)

/** One hand over his eyes, to look far. */
export const lookFar = (boy: Rig, amount: number) =>
  pose(boy, -1, { at: [0.165, 1.03, 0.185], elbow: [1, 0.7, 0.2], fingers: [-0.5, 0.68, 0.54], palm: [-0.7, -0.68, 0.1], curl: 0.06 }, amount)

/** The same for a villager. */
export function shadeEyes(villager: Rig, amount: number) {
  const size = villager.person.height ?? 1
  pose(villager, 1, { at: [0.25 * size, 1.75 * size, 0.26], elbow: [1, 1.3, 0.3], fingers: [-0.88, 0.32, 0.25], palm: [-0.25, -0.9, 0.05], curl: 0.06 }, amount)
}

/** A man with a stick waves with his left hand. */
export function waveFreeHand(villager: Rig, now: number, amount: number) {
  const size = villager.person.height ?? 1
  const wave = Math.sin(now * 6)
  pose(villager, 1, { at: [(0.39 + wave * 0.04) * size, 1.6 * size, 0.2], elbow: [1, 1 * size, 0], fingers: [0.1 + wave * 0.28, 1, 0.08], palm: [0, -0.05, 1], curl: 0.08 }, amount)
}
