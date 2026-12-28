import { easeInOut } from '../../math'
import { near, VIEW } from '../../pond/scene'
import { shoreAt } from '../../pond/shore'
import { followMoves, type Move, type Shot } from '../../stage/shot'
import { T } from './timeline'
import { HOMEWARD, LAST, TO_CHILD, walkAt } from './walk'

const { over, overClose, manSpeaks, manClose, fairy, fairyClose } = VIEW
/** All three axes. */
const wide = near([19.72, 1.35, -45.7], [18.88, 0.5, -42.3], 46)
const wideClose = near([19.6, 1.25, -45.3], [18.88, 0.52, -42.3], 46)
/** Him, and the gold axe beside him. */
const tempted = near([19.4, 1.6, -41.95], [20.3, 1.2, -45.8], 42)
const temptedClose = near([19.25, 1.6, -42.3], [20.36, 1.3, -45.78], 42)
/** Past the fairy, to him. */
const given = near([17.95, 2.1, -39.6], [19.95, 0.6, -44.9], 46)
const givenClose = near([18.35, 2, -40.5], [20.15, 0.8, -45.2], 46)
const hurrah = near([19.1, 1.5, -41.9], [20.55, 1.35, -45.7], 46)

const MOVES: Move[] = [
  { until: T.ask - 0.2, from: over, to: overClose, width: 0.55, ease: easeInOut },
  { until: T.line, from: fairy, to: fairyClose, width: 0.5, ease: easeInOut },
  { until: T.heard, from: fairyClose, to: fairyClose, width: 0.5, raise: 0.13 },
  { until: T.gold, from: manSpeaks, to: manSpeaks, width: 0.55, raise: 0.12 },
  { until: T.noLie, from: wideClose, to: wide, width: 0.72, ease: easeInOut },
  { until: T.honest, from: tempted, to: temptedClose, width: 0.72, ease: easeInOut },
  { until: T.wow, from: wide, to: wideClose, width: 0.72, ease: easeInOut },
  { until: T.give - 0.1, from: manSpeaks, to: manClose, width: 0.55, ease: easeInOut },
  { until: T.happy - 0.4, from: given, to: givenClose, width: 0.7, ease: easeInOut },
  { until: T.walk, from: hurrah, to: hurrah, width: 0.7 },
]

/** He walks home, and the camera goes along beside him. At the end he looks at the child. */
export function shootMine(shot: Shot, t: number) {
  if (t < T.walk) return followMoves(shot, MOVES, t)
  const isLast = t >= T.stop
  const { x, z } = isLast ? LAST : walkAt(t)
  const turn = isLast ? TO_CHILD - 0.3 : HOMEWARD - 0.5 - 0.4 * ((t - T.walk) / (T.stop - T.walk))
  const far = isLast ? 3.6 + 0.4 * easeInOut(Math.min(1, (t - T.stop) / (T.end - T.stop))) : 3.7
  const ground = shoreAt(x, z)
  shot.from.set(x + Math.sin(turn) * far, ground + 1.75, z + Math.cos(turn) * far)
  shot.at.set(x, ground + 1.12, z)
  Object.assign(shot, { fov: 44, width: 0.6, raise: 0.05, shake: 0 })
}
