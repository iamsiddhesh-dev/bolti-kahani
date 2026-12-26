import { Vector3 } from 'three'
import { easeInOut, easeOut, lerp, smooth } from '../../math'
import { followMoves, frame, glide, type Move, type Shot } from '../../stage/shot'
import { pointOnPath } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { boyProgress } from './flock'
import { T } from './timeline'

const H = BOY_SPOT.y
const BEHIND_BOY = frame([1.7, H + 3.5, 4.6], [1.3, H - 0.9, -8.5], 44)
const LEANING_IN = frame([1.75, H + 1.3, -4.5], [-0.1, H + 0.82, -1.2], 34)

const HELLO = frame([-1.1, H + 1.1, 3.6], [0.35, H + 0.75, -0.8], 42)
const HELLO_CLOSE = frame([-0.5, H + 1.1, 3], [0.55, H + 0.75, -0.8], 40)

/** From the moment he sees how far the sheep went. */
const MOVES: Move[] = [
  { until: T.far, from: BEHIND_BOY, to: BEHIND_BOY },
  { until: T.line, from: BEHIND_BOY, to: frame([1.6, H + 3.4, 3.4], [1.4, H - 1.1, -9], 41), width: 0.95 },
  {
    until: T.speak,
    from: frame([2.5, H + 1.55, -5.6], [-0.1, H + 0.82, -1.2], 36),
    to: LEANING_IN,
    raise: 0.12, ease: easeInOut,
  },
  { until: T.heard, from: LEANING_IN, to: LEANING_IN, raise: 0.12 },
  { until: T.follow, from: LEANING_IN, to: frame([1.4, H + 1.2, -3.85], [-0.1, H + 0.82, -1.2], 37), raise: 0.12 },
  { until: T.after, from: BEHIND_BOY, to: frame([1.7, H + 3.2, -1.6], [2.3, H - 2, -11.5], 44), width: 0.95 },
  {
    until: T.nap + 0.1,
    from: frame([0.1, H + 1.5, -2.4], [1.2, H - 0.9, -9.5], 48),
    to: frame([0.1, H + 1.4, -2], [0.9, H - 0.5, -8], 48),
    width: 1.1,
  },
  {
    until: T.wake + 0.35,
    from: frame([-2.6, H + 0.85, -5.5], [1.5, H + 0.2, -7.4], 38),
    to: frame([-1.9, H + 0.75, -5.8], [1.5, H + 0.25, -7.4], 36),
    width: 0.8, ease: easeInOut,
  },
  {
    until: T.alone,
    from: frame([1.6, H + 1.3, -6.2], [-0.3, H + 0.55, -1.8], 42),
    to: frame([1.3, H + 1.15, -4.9], [-0.3, H + 0.5, -1.6], 40),
    width: 0.9, ease: easeInOut,
  },
  {
    until: T.yawn - 0.3,
    from: frame([3.4, H + 2, -7.4], [-0.2, H + 0.6, -1.2], 42),
    to: frame([2.8, H + 1.6, -6], [-0.1, H + 0.7, -1.2], 38),
    width: 1.1, ease: easeInOut,
  },
  {
    until: T.end,
    from: frame([2.8, H + 1.6, -6], [-0.1, H + 0.7, -1.2], 38),
    to: frame([1.9, H + 1.3, -4.4], [-0.1, H + 0.74, -1.2], 34),
    raise: 0.12, width: 0.72, ease: easeInOut,
  },
]

const HIGH = frame([15, 11, -24], [-3, 1.5, -47], 48)
const ahead = new Vector3()
const side = new Vector3()

/** From over the village down to the path, and then backwards in front of the boy. */
function findTheBoy(shot: Shot, t: number) {
  const k = easeInOut(smooth(0.4, 4.6, t))
  pointOnPath(boyProgress(t) + lerp(0.075, 0.05, smooth(4, T.everyDay, t)), 1.1, ahead, side)
  ahead.y += 1.15
  shot.from.lerpVectors(HIGH.from, ahead, k)
  shot.from.y += Math.sin(k * Math.PI) * 1.2
  pointOnPath(boyProgress(t) - 0.012, 0, ahead, side)
  ahead.y += 0.75
  shot.at.lerpVectors(HIGH.at, ahead, easeOut(k))
  Object.assign(shot, { fov: lerp(HIGH.fov, 40, k), raise: 0.05, width: 0.9, shake: 0 })
}

/** From the side, as they climb. A tall screen only has room for the boy and the first sheep. */
function climb(shot: Shot, t: number, isTall: boolean) {
  const k = smooth(T.everyDay, T.you, t)
  pointOnPath(boyProgress(t) - (isTall ? 0.014 : 0.06), 0, shot.at, side)
  shot.at.y += isTall ? 0.5 : 0.7
  shot.from.set(lerp(1.5, -2.4, k), lerp(3.8, 6.2, k), lerp(-26.5, -23.4, k))
  Object.assign(shot, { fov: 38, raise: isTall ? 0.02 : 0.05, width: isTall ? 0.68 : 1.2, shake: 0 })
}

/** Slowly closer to him, with the sheep walking off behind. A tall screen looks more at the boy. */
function sayHello(shot: Shot, t: number, isTall: boolean) {
  glide(shot, (t - T.you) / (T.far - T.you), HELLO, HELLO_CLOSE)
  if (isTall) shot.at.x += 0.45
  Object.assign(shot, { raise: 0.04, width: 0.85, shake: 0 })
}

export function shootMorning(shot: Shot, t: number, _dt: number, isTall: boolean) {
  if (t < T.everyDay) return findTheBoy(shot, t)
  if (t < T.you) return climb(shot, t, isTall)
  if (t < T.far) return sayHello(shot, t, isTall)
  followMoves(shot, MOVES, t)
  if (isTall && t < T.line) {
    // Closer, or the sheep are too small to see, and the boy must stay in the picture.
    shot.width = 0.78
    shot.at.x -= 0.95
  }
  if (t > T.heard && t < T.follow) shot.shake = 0.05
}
