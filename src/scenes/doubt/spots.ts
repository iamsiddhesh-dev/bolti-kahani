import { Vector3 } from 'three'
import { onGround, pointOnPath } from '../../world/ground'

/** Where the boy stops on the path, 0 is its end in the village. */
export const BOY_STOPS = 0.055
const DADA_STANDS = 0.022

const point = new Vector3()
const direction = new Vector3()
pointOnPath(BOY_STOPS, 0, point, direction)
export const BOY_AT = point.clone()
pointOnPath(DADA_STANDS, 0, point, direction)
export const DADA_AT = point.clone()

/** From Dada ji to the boy, and to Dada ji's left. */
const apart = BOY_AT.distanceTo(DADA_AT)
const AHEAD = { x: (BOY_AT.x - DADA_AT.x) / apart, z: (BOY_AT.z - DADA_AT.z) / apart }
const LEFT = { x: AHEAD.z, z: -AHEAD.x }
export const TO_BOY = Math.atan2(AHEAD.x, AHEAD.z)

/** A place in metres to Dada ji's left and in front of him. */
export const spot = (left: number, ahead: number) =>
  onGround(DADA_AT.x + LEFT.x * left + AHEAD.x * ahead, DADA_AT.z + LEFT.z * left + AHEAD.z * ahead)

/** Dada ji first. The others drink tea in a ring behind him. */
export const TEA_SPOTS = [
  DADA_AT,
  ...[[1.75, -1.5], [-1.7, -1.5], [2.5, -2.7], [-2.5, -2.6], [1.1, -3.9], [-0.9, -3.9], [0.2, -2.3]].map(
    ([left, ahead]) => spot(left, ahead),
  ),
]
export const RING = spot(0.1, -2.9)
