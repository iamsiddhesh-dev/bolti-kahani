import { easeInOut } from '../../math'
import { VIEW } from '../../pond/scene'
import { followMoves, glide, type Move, type Shot } from '../../stage/shot'
import { useGame } from '../../store'
import { T } from './timeline'

const { over, overClose, man, manClose, manSpeaks, fairy, fairyClose } = VIEW

const MOVES: Move[] = [
  { until: T.tell, from: fairy, to: fairyClose, width: 0.56, ease: easeInOut },
  { until: T.line, from: man, to: manClose, width: 0.5, ease: easeInOut },
  { until: T.look, from: manSpeaks, to: manSpeaks, width: 0.5, raise: 0.13 },
  { until: T.dive - 0.1, from: fairy, to: fairyClose, width: 0.5, ease: easeInOut },
  { until: T.end, from: overClose, to: over, width: 0.55, ease: easeInOut },
]

/** While they talk, the picture cuts to the one who is talking. */
export function shootTell(shot: Shot, t: number) {
  followMoves(shot, MOVES, t)
  if (t < T.line || t >= T.heard) return
  const { talk, aside } = useGame.getState()
  const goal = talk.partner !== 'waiting' ? fairyClose : aside ? over : manSpeaks
  glide(shot, 0, goal, goal)
}
