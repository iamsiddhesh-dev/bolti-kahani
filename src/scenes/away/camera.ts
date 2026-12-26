import { easeInOut } from '../../math'
import { followMoves, type Frame, type Move, type Shot, frame } from '../../stage/shot'
import { BOY_SPOT } from '../../world/places'
import { spot } from './spots'
import { T } from './timeline'

const H = BOY_SPOT.y

type Place = [left: number, ahead: number, up: number]
/** A camera placed from where the boy stands and looks. `up` is metres above the hilltop. */
function near([left, ahead, up]: Place, [atLeft, atAhead, atUp]: Place, fov: number): Frame {
  const from = spot(left, ahead)
  const at = spot(atLeft, atAhead)
  return frame([from.x, H + up, from.z], [at.x, H + atUp, at.z], fov)
}

const FACING = near([1.7, 5.4, 1.25], [-0.1, 0, 0.8], 40)
const FACING_CLOSE = near([1.2, 4, 1.15], [-0.1, 0, 0.85], 38)
const SHOUTING = near([1.3, 4.1, 1.2], [0.1, 0.4, 1.05], 42)

const MOVES: Move[] = [
  {
    until: T.hill,
    from: frame([-5, H + 3, -4], [-1, 6.5, -14], 44),
    to: frame([-3, H + 2, -9], [8, 3.5, -27], 40),
    ease: easeInOut,
  },
  {
    until: T.line,
    from: near([-6.5, 1.4, 1.5], [0, 1, 0.7], 42),
    to: near([-5.2, 2.2, 1.3], [0, 1, 0.75], 42),
    width: 1.55,
  },
  { until: T.speak, from: FACING, to: FACING_CLOSE, raise: 0.12, width: 1, ease: easeInOut },
  { until: T.heard, from: FACING_CLOSE, to: FACING_CLOSE, raise: 0.12, width: 1 },
  { until: T.words, from: FACING_CLOSE, to: SHOUTING, raise: 0.12, width: 0.9 },
  {
    until: T.run,
    from: near([-0.9, -1.5, 1.95], [0.2, 3.5, 0.75], 46),
    to: near([-0.85, -1.2, 1.9], [0.3, 3.6, 0.8], 44),
    raise: 0.06, width: 1.2,
  },
  {
    until: T.trip,
    from: near([6.2, 5.2, 1.6], [0.7, 4.7, 0.45], 42),
    to: near([5.8, 7.2, 1.3], [1.5, 7.8, 0.35], 42),
    width: 1.15, ease: easeInOut,
  },
  {
    until: T.up,
    from: near([5.8, 7.2, 1.3], [1.5, 7.8, 0.35], 42),
    to: near([4.8, 7.9, 0.95], [1.6, 8.6, 0.05], 38),
    width: 1.15,
  },
  {
    until: T.gone,
    from: near([4.8, 7.9, 0.95], [1.6, 8.6, 0.05], 38),
    to: near([3.2, 5.5, 1.6], [1.6, 14, -0.8], 42),
    width: 0.9, ease: easeInOut,
  },
  {
    until: T.well - 0.4,
    from: near([0.8, 6, 1.3], [-0.2, -0.6, 1], 42),
    to: near([0.7, 5, 1.3], [-0.1, -0.6, 1.05], 42),
    width: 1.1,
  },
  {
    until: T.tea,
    from: near([-0.6, 3.6, 1.3], [0.3, 0, 1.15], 40),
    to: near([-0.6, 3.2, 1.3], [0.3, 0, 1.15], 38),
    width: 0.9,
  },
  {
    until: T.safe,
    from: near([-0.6, 1.2, 1.35], [-0.95, -1.5, 1.25], 40),
    to: near([-0.65, 0.9, 1.35], [-0.95, -1.5, 1.3], 38),
  },
  {
    until: T.bye,
    from: frame([-0.9, H + 0.9, 3.4], [0, H + 0.6, -1.2], 40),
    to: frame([-1.3, H + 1.6, 5.2], [0, H + 0.6, -2], 42),
    width: 1, ease: easeInOut,
  },
  {
    until: T.end,
    from: frame([-1.3, H + 1.6, 5.2], [0, H + 0.6, -2], 42),
    to: frame([-1.8, H + 3.8, 8.6], [0, H + 0.2, -6], 44),
    width: 1, ease: easeInOut,
  },
]

export function shootAway(shot: Shot, t: number) {
  followMoves(shot, MOVES, t)
  if (t > T.heard && t < T.words) shot.shake = 0.05
  if (t > T.trip + 0.55 && t < T.trip + 0.8) shot.shake = 0.08
}
