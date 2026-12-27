import { easeInOut } from '../../math'
import { near, VIEW } from '../../pond/scene'
import { shoreAt } from '../../pond/shore'
import { followMoves, type Move, type Shot } from '../../stage/shot'
import { T } from './timeline'
import { HOMEWARD, walkAt } from './walk'

const { over, overClose, manSpeaks, fairy, fairyClose } = VIEW
/** All three axes. */
const wide = near([20.2, 1.3, -46], [18.93, 0.6, -42.3], 42)

const MOVES: Move[] = [
  { until: T.ask - 0.2, from: over, to: overClose, width: 0.55, ease: easeInOut },
  { until: T.line, from: fairy, to: fairyClose, width: 0.5, ease: easeInOut },
  { until: T.heard, from: fairyClose, to: fairyClose, width: 0.5, raise: 0.13 },
  { until: T.all, from: manSpeaks, to: manSpeaks, width: 0.55, raise: 0.12 },
  { until: T.home, from: fairyClose, to: wide, width: 0.72, ease: easeInOut },
  { until: T.bye, from: fairy, to: fairy }, // the camera goes with him
  { until: T.end, from: near([19.7, 1.7, -39.4], [18.6, 0.75, -43.4], 42), to: near([19.9, 2, -38.8], [18.4, 0.85, -43.6], 42), width: 0.6, ease: easeInOut },
]

/** He walks home, and the camera goes along beside him. */
export function shootMine(shot: Shot, t: number) {
  followMoves(shot, MOVES, t)
  if (t < T.home || t >= T.bye) return
  const { x, z } = walkAt(t)
  const turn = HOMEWARD - 0.5 - 0.6 * ((t - T.home) / (T.bye - T.home))
  const ground = shoreAt(x, z)
  shot.from.set(x + Math.sin(turn) * 3.7, ground + 1.75, z + Math.cos(turn) * 3.7)
  shot.at.set(x, ground + 1.12, z)
  Object.assign(shot, { fov: 44, width: 0.6, raise: 0.05 })
}
