import { useGame } from '../../store'
import type { Shot } from '../../stage/shot'
import { BOY_SPOT } from '../../world/places'

let down = 0

/** The boy stands clear of the words: in the middle on an upright phone, on the right on a wide screen. */
export function shootHome(shot: Shot, now: number, dt: number, isTall: boolean) {
  const drift = Math.sin(now * 0.12) * 0.3
  const { y } = BOY_SPOT
  if (isTall) {
    // A short phone has less room between the words and the button, so he stands further away.
    const isShort = innerWidth / innerHeight > 0.52
    // The welcome page has a tall panel, so he stands higher. He needs room above him to jump for a new flower.
    const { page, blooming } = useGame.getState()
    down += ((page === 'welcome' ? -0.12 : blooming ? 0.05 : 0) - down) * (1 - Math.exp(-dt * 4))
    shot.from.set(-0.7 + drift * 0.4, y + 0.95, 3.7)
    shot.at.set(0.6 + drift * 0.2, y + 0.72, -0.6)
    shot.fov = isShort ? 43 : 33
    shot.raise = (isShort ? 0.045 : 0.03) - down
  } else {
    shot.from.set(-2.1 + drift, y + 1.05, 3.9)
    shot.at.set(-0.62 + drift * 0.3, y + 0.8, -0.6)
    shot.fov = 34
    shot.raise = -0.02
  }
  shot.width = 0.72
  shot.shake = 0
}
