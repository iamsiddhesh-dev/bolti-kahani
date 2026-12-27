import { onGround } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'

/** From the boy to the wolf, and to the boy's left. */
const AHEAD = { x: -0.68, z: 0.733 }
const LEFT = { x: 0.733, z: 0.68 }
export const TO_WOLF = Math.atan2(AHEAD.x, AHEAD.z)

/** A place on the hill, in metres to the left of the boy and in front of him. */
export const spot = (left: number, ahead: number) =>
  onGround(BOY_SPOT.x + LEFT.x * left + AHEAD.x * ahead, BOY_SPOT.z + LEFT.z * left + AHEAD.z * ahead)

export const WOLF_AHEAD = 3.5
export const WOLF_STANDS = spot(0, WOLF_AHEAD)

/** The village stands behind him. Dada ji and Aunty are closest. */
export const BEHIND_BOY = [
  [0.85, -1.5], [-0.9, -1.4], [-2, -1.2], [1.9, -2.3], [0, -2.5], [-3, -1.9], [-1.4, -2.7], [0.9, -3.3],
].map(([left, ahead]) => spot(left, ahead))

/** When it is over, Dada ji comes to pat his head. */
export const BESIDE_BOY = spot(0.72, -0.3)

/** The stone he sat on this morning. He steps up on it to shout. */
export const STONE = onGround(0.02, -0.62).setY(BOY_SPOT.y + 0.36)

/** The last picture: he is in front, and nobody hides anybody. */
export const END_BOY = onGround(-0.75, -0.1)
export const END_CROWD = [
  [0.55, -1.7], [-1.75, -1.5], [-2.75, -1.9], [2.3, -2.5], [1.4, -2.1], [-3.6, -1.4], [-0.6, -2.4], [3.2, -2],
].map(([x, z]) => onGround(x, z))

export const SAFE_SHEEP = [
  { x: 2.3, z: -0.4, turn: -2.2, size: 1 },
  { x: -3.1, z: 0.5, turn: 1.2, size: 1.08 },
  { x: 3.6, z: 1.3, turn: -0.9, size: 0.95 },
  { x: -4.6, z: -1.6, turn: 0.4, size: 1 },
  { x: 5, z: -0.4, turn: -1.4, size: 1.05 },
  { x: 0.35, z: 0.45, turn: -1.5, size: 0.66 },
  { x: 4.6, z: -3.2, turn: 0.3, size: 1 },
]
