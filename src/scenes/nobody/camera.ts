import { easeInOut, easeOut } from '../../math'
import { frame, glide, type Frame, type Shot } from '../../stage/shot'
import { BOY_SPOT } from '../../world/places'
import { T } from './timeline'

const H = BOY_SPOT.y

type Move = { until: number; from: Frame; to: Frame; raise?: number; width?: number; ease?: (k: number) => number }

const FACING_BOY = frame([1.2, H + 1.15, -5.2], [-0.45, H + 0.72, -0.8], 38)
const SHOUTING = frame([0.8, H + 1.05, -4.3], [-0.4, H + 0.8, -1], 38)
const OVER_VILLAGE = frame([1.2, 4.2, -34.5], [-2.6, 1.3, -46], 48)

/** One shot after another. Each glides from its first frame to its second. */
const MOVES: Move[] = [
  { until: T.see, from: frame([-1.2, H + 0.8, -1.9], [-3.4, H + 0.5, 1.6], 42), to: frame([-1.1, H + 0.7, -1.6], [-2.8, H + 0.45, 1.1], 40) },
  { until: T.turn, from: frame([1.5, H + 1.35, -6], [-0.5, H + 0.72, -0.5], 40), to: frame([1.4, H + 1.3, -5.7], [-0.5, H + 0.72, -0.6], 40), width: 1 },
  { until: T.heard, from: frame([1.4, H + 1.3, -5.7], [-0.5, H + 0.72, -0.6], 40), to: FACING_BOY, raise: 0.12, width: 0.95, ease: easeInOut },
  { until: T.follow, from: FACING_BOY, to: SHOUTING, raise: 0.12, width: 0.85 },
  { until: T.village, from: frame([0.3, H + 2.3, 3], [-0.6, H + 0.4, -14], 46), to: OVER_VILLAGE, ease: easeInOut, width: 0.92 },
  { until: T.ask, from: OVER_VILLAGE, to: frame([-1, 2, -39.6], [-2.3, 1.25, -45.4], 42), width: 0.92 },
  { until: T.back, from: frame([-1.9, 1.6, -41.2], [-2.2, 1.35, -44.8], 42), to: frame([-2, 1.55, -41.6], [-2.4, 1.35, -44.8], 42), width: 1.1 },
  { until: T.quiet, from: frame([-1.6, 1.8, -40.6], [-2.3, 1.2, -45.4], 42), to: frame([-1, 2.3, -38.8], [-2.3, 1.2, -45.4], 42), width: 0.92, ease: easeInOut },
  { until: T.go, from: frame([0.35, H + 1.6, 1.9], [-0.2, H + 0.6, -5], 42), to: frame([0.45, H + 2.7, 3.9], [-0.3, H - 0.4, -9], 44), ease: easeInOut },
  { until: T.end, from: frame([1.7, H + 1.2, -5.6], [-0.8, H + 0.7, -0.6], 40), to: frame([1.9, H + 1.25, -5.8], [-1, H + 0.65, -0.6], 40), width: 0.9, ease: easeInOut },
]

export function shootNobody(shot: Shot, t: number) {
  const i = MOVES.findIndex(({ until }) => t < until)
  const move = MOVES.at(i)!
  const start = i > 0 ? MOVES[i - 1].until : i < 0 ? MOVES.at(-2)!.until : 0
  glide(shot, (t - start) / (move.until - start), move.from, move.to, move.ease ?? easeOut)
  shot.shake = t > T.heard && t < T.follow ? 0.05 : 0
  shot.raise = move.raise ?? 0.04
  shot.width = move.width ?? 0.72
}
