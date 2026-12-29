import { Vector3 } from 'three'
import { pose } from '../cast/gestures'
import type { Rig } from '../cast/rig'
import { heightAt } from '../world/ground'
import { BOY_SPOT } from '../world/places'

/** Where he is when he sits on his stone. */
export const SEAT_Z = -0.98

/** His left hand lies on his knee. */
export const restOnKnee = (boy: Rig, amount: number) =>
  pose(boy, 1, { at: [0.13, 0.625, 0.145], elbow: [0.8, 0.5, -0.2], fingers: [-0.1, -0.3, 0.95], palm: [0, -0.95, -0.3], curl: 0.3 }, amount)

/** Bored on his stone, with his chin in one hand. Put him on the seat first. `bored` is only his head and arms. */
export function sitBored(boy: Rig, now: number, sitting: number, bored = sitting) {
  const size = boy.person.height!
  const ground = heightAt(BOY_SPOT.x, BOY_SPOT.z) - boy.root.position.y
  const swing = Math.sin(now * 2.6) * 0.09
  boy.turnHead(Math.sin(now * 0.5) * 0.28 * bored, 0.16 * bored)
  boy.reach('LegL', new Vector3(0.12 * size, ground + 0.07, 0.44), new Vector3(0.14, 2, 1.6), sitting)
  const footUp = ground + 0.1 + Math.max(0, swing)
  boy.reach('LegR', new Vector3(-0.12 * size, footUp, 0.4 + swing), new Vector3(-0.14, 2, 1.6), sitting)
  pose(boy, -1, { at: [0.045, 0.8, 0.185], elbow: [0.5, 0.2, 0.7], fingers: [-0.05, 0.97, 0.2], palm: [-0.1, 0.2, -0.97], curl: 0.85 }, bored)
  restOnKnee(boy, bored)
}
