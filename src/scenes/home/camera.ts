import type { Shot } from '../../stage/shot'
import { BOY_SPOT } from '../../world/places'

/** Drifts slowly behind the boy, looking down at the village. */
export function shootHome(shot: Shot, now: number, isTall: boolean) {
  const drift = Math.sin(now * 0.12) * 0.5
  const { y } = BOY_SPOT
  if (isTall) {
    shot.from.set(-0.9 + drift * 0.4, y + 1, 3.6)
    shot.at.set(0.85 + drift * 0.2, y + 0.72, -0.6)
  } else {
    shot.from.set(-2.7 + drift, y + 1.25, 3.5)
    shot.at.set(0.9 + drift * 0.3, y + 1.25, -8)
  }
  shot.fov = isTall ? 34 : 44
  shot.raise = isTall ? -0.05 : -0.02
  shot.width = 0.72
  shot.shake = 0
}
