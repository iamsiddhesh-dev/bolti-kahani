import { VIEW } from '../../pond/scene'
import { easeInOut } from '../../math'
import { followMoves, type Move, type Shot } from '../../stage/shot'
import { T } from './timeline'

const { high, over, overClose, man, manClose, manSpeaks, fairy, fairyClose } = VIEW

const MOVES: Move[] = [
  { until: T.you, from: high, to: over, width: 0.62, ease: easeInOut },
  { until: T.slip, from: man, to: manClose, width: 0.5, ease: easeInOut },
  { until: T.fell, from: over, to: overClose, width: 0.55 },
  { until: T.deep, from: man, to: manClose, width: 0.5 },
  { until: T.line, from: overClose, to: over, width: 0.55, ease: easeInOut },
  { until: T.shine, from: manSpeaks, to: manSpeaks, width: 0.5, raise: 0.12 },
  { until: T.fairy, from: over, to: overClose, width: 0.55, ease: easeInOut },
  { until: T.end, from: fairy, to: fairyClose, width: 0.56, ease: easeInOut },
]

export const shootFell = (shot: Shot, t: number) => followMoves(shot, MOVES, t)
