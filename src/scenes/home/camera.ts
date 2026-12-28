import { Vector3 } from 'three'
import { lerp } from '../../math'
import { isPaper } from '../../pages/names'
import type { Shot } from '../../stage/shot'
import { useGame } from '../../store'
import { onGround } from '../../world/ground'

type View = { from: Vector3; at: Vector3; fov: number; raise: number }

const above = (x: number, z: number, metres: number) => {
  const place = onGround(x, z)
  place.y += metres
  return place
}
const view = (from: Vector3, at: Vector3, fov: number, raise = 0): View => ({ from, at, fov, raise })

/** Upright phones: the boy stands low, with the sky above him for the kites and the paper pages. In the practice he stands high, over the words. A short phone shows less sky. */
const TALL = {
  open: view(above(-0.8, 4.6, 0.9), above(0.1, -1.2, 1.5), 50, -0.1),
  language: view(above(-0.9, 5.6, 0.7), above(0.1, -1.2, 2.6), 56, -0.08),
  home: view(above(-0.9, 5.2, 0.75), above(0.1, -1.2, 1.9), 48, -0.06),
  practice: view(above(-0.8, 4.2, 1), above(0.4, -1.2, 0.75), 46, 0.12),
  paper: view(above(-0.9, 5.9, 0.7), above(0.1, -1.2, 2.9), 56, -0.13),
}
const SHORT = {
  ...TALL,
  language: { ...TALL.language, raise: 0 },
  home: { ...TALL.home, fov: 54, raise: 0 },
}
/** Wide screens: the kites and the paper are in the middle, the boy stands on the right of them. */
const WIDE_KITES = view(above(-0.9, 5, 0.8), above(-1.35, -1.2, 1.75), 44, -0.05)
const WIDE = {
  open: WIDE_KITES,
  language: view(above(-0.9, 5, 0.8), above(-2.15, -1.2, 1.9), 46, -0.05),
  home: WIDE_KITES,
  practice: view(above(-0.8, 4.6, 1), above(0.8, -1.2, 0.7), 40, 0.12),
  paper: view(above(-0.9, 5, 0.8), above(-2.15, -1.2, 2), 50),
}

const current = { ...view(new Vector3(), new Vector3(), 50), seenAt: -Infinity }
const drift = new Vector3()

/** Glides from page to page. Coming from the story it is there at once. */
export function shootHome(shot: Shot, now: number, dt: number, isTall: boolean) {
  const { page } = useGame.getState()
  const views = !isTall ? WIDE : innerWidth / innerHeight > 0.52 ? SHORT : TALL
  const want = isPaper(page) ? views.paper : views[page]
  const seenAt = performance.now()
  const k = seenAt - current.seenAt > 500 ? 1 : 1 - Math.exp(-dt * 2.2)
  current.seenAt = seenAt
  current.from.lerp(want.from, k)
  current.at.lerp(want.at, k)
  current.fov = lerp(current.fov, want.fov, k)
  current.raise = lerp(current.raise, want.raise, k)

  drift.set(Math.sin(now * 0.25) * 0.12, Math.sin(now * 0.19) * 0.04, 0)
  shot.from.copy(current.from).add(drift)
  shot.at.copy(current.at)
  shot.fov = current.fov
  shot.raise = current.raise
  shot.width = 0.6
  shot.wide = undefined
  shot.shake = 0
}
