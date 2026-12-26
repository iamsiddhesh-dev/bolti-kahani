import { Vector3 } from 'three'
import type { Rig } from '../cast/rig'
import { heightAt } from '../world/ground'
import { BOY_SPOT } from '../world/places'

/** Where he is when he sits on his stone. */
export const SEAT_Z = -0.98

/** Bored on his stone, with his chin in one hand. Put him on the seat first. `bored` is only his head and arms. */
export function sitBored(boy: Rig, now: number, sitting: number, bored = sitting) {
  const size = boy.person.height!
  const ground = heightAt(BOY_SPOT.x, BOY_SPOT.z) - boy.root.position.y
  const swing = Math.sin(now * 2.6) * 0.09
  boy.turnHead(Math.sin(now * 0.5) * 0.28 * bored, 0.16 * bored)
  boy.reach('LegL', new Vector3(0.12 * size, ground + 0.07, 0.44), new Vector3(0.14, 2, 1.6), sitting)
  const footUp = ground + 0.1 + Math.max(0, swing)
  boy.reach('LegR', new Vector3(-0.12 * size, footUp, 0.4 + swing), new Vector3(-0.14, 2, 1.6), sitting)
  boy.reach('ArmR', new Vector3(-0.03, 1.5 * size, 0.2), new Vector3(-0.35, 0.2, 0.9), bored)
  boy.reach('ArmL', new Vector3(0.13, 0.98 * size, 0.27), new Vector3(0.7, 0.5, 0.1), bored)
}
