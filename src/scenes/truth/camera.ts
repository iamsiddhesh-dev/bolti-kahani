import { easeOut } from '../../math'
import { frame, glide, type Frame, type Shot } from '../../stage/shot'
import { BOY_SPOT } from '../../world/places'
import { T } from './timeline'

const H = BOY_SPOT.y

type Move = { until: number; from: Frame; to: Frame; raise?: number; width?: number }
const hold = (view: Frame) => ({ from: view, to: view })

const BOY_CLOSE = frame([1.15, H + 0.95, -4.9], [-0.02, H + 0.8, -1.2], 34)
const BOY_CLOSER = frame([0.9, H + 0.95, -4.4], [-0.02, H + 0.82, -1.2], 34)

/** One shot after another. Each glides from its first frame to its second. */
const MOVES: Move[] = [
  { until: T.tree, from: frame([4.7, H + 0.8, -4.6], [2.4, H + 0.65, -2.7], 40), to: frame([4.5, H + 0.6, -4.5], [2.4, H + 0.58, -2.7], 37), width: 0.95 },
  { until: T.ask, from: frame([5, H + 1.35, -3.9], [8.7, H + 1.35, -1.1], 42), to: frame([5.4, H + 1.35, -3.6], [8.7, H + 1.4, -1.1], 42), width: 0.95 },
  { until: T.stare, from: frame([0.1, H + 1.3, -1.5], [0.7, H + 1.35, -4.3], 40), to: frame([0.2, H + 1.32, -1.8], [0.7, H + 1.4, -4.3], 38) },
  { until: T.truth, from: frame([1.25, H + 1.75, 1.9], [-0.1, H + 0.95, -3.6], 42), to: frame([1.05, H + 1.6, 1.3], [-0.1, H + 0.95, -3.6], 42), width: 1.05 },
  { until: T.speak, from: BOY_CLOSE, to: BOY_CLOSER, raise: 0.12 },
  { until: T.gasp, ...hold(BOY_CLOSER), raise: 0.12 },
  { until: T.ran, from: frame([-0.3, H + 1.2, -0.6], [-0.1, H + 1.15, -4.4], 48), to: frame([-0.3, H + 1.2, -0.9], [-0.1, H + 1.2, -4.4], 48), width: 0.95 },
  { until: T.tea, from: frame([0.1, H + 1.25, -1.5], [0.72, H + 1.3, -4.3], 40), to: frame([0.3, H + 1.3, -2], [0.72, H + 1.4, -4.3], 38) },
  { until: T.leave, from: frame([-0.1, H + 1.2, -1.5], [-0.95, H + 1.2, -3.9], 40), to: frame([-0.3, H + 1.25, -1.8], [-0.95, H + 1.25, -3.9], 38) },
  { until: T.alone, from: frame([1.5, H + 1.7, 1.9], [-1, H + 0.7, -5], 42), to: frame([1.7, H + 2, 2.5], [-1.2, H + 0.4, -6], 42) },
  { until: T.end, from: frame([1.6, H + 1.1, -5.2], [-1.6, H + 0.75, 0.8], 38), to: frame([1.2, H + 1.05, -4.7], [-1.7, H + 0.75, 0.8], 36) },
]

export function shootTruth(shot: Shot, t: number) {
  const i = MOVES.findIndex(({ until }) => t < until)
  const move = MOVES.at(i)!
  const start = i > 0 ? MOVES[i - 1].until : i < 0 ? MOVES.at(-2)!.until : 0
  glide(shot, (t - start) / (move.until - start), move.from, move.to, easeOut)
  shot.shake = 0
  shot.raise = move.raise ?? 0.04
  shot.width = move.width ?? 0.72
}
