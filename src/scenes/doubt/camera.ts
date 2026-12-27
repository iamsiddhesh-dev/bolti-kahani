import { Vector3 } from 'three'
import { easeInOut } from '../../math'
import { followMoves, frame, type Frame, type Move, type Shot } from '../../stage/shot'
import { useGame } from '../../store'
import { heightAt, pointOnPath } from '../../world/ground'
import { boyProgress } from './boy'
import { spot } from './spots'
import { T } from './timeline'

type Place = [left: number, ahead: number, up: number]
/** A camera placed from where Dada ji stands and looks. */
function near([left, ahead, up]: Place, [atLeft, atAhead, atUp]: Place, fov: number): Frame {
  const from = spot(left, ahead)
  const at = spot(atLeft, atAhead)
  return frame([from.x, from.y + up, from.z], [at.x, at.y + atUp, at.z], fov)
}

/** Both of them, from the side. */
const BOTH = near([3.4, 1.9, 1.25], [0, 0.75, 1.02], 38)
const BOTH_CLOSE = near([2.9, 1.7, 1.25], [0, 0.7, 1.12], 38)
/** Dada ji over the boy's shoulder. */
const DADA = near([0.85, 2.75, 1.25], [-0.1, 0, 1.42], 38)
const DADA_CLOSE = near([0.75, 2.3, 1.25], [-0.12, 0, 1.5], 36)
/** The boy over Dada ji's shoulder, so the child sees the face they are playing. */
const BOY = near([1.15, 0.3, 1.25], [0.05, 1.7, 0.86], 42)

const MOVES: Move[] = [
  {
    until: 2.1,
    from: near([3.9, -3.6, 2.7], [-0.6, 7, 0.7], 46),
    to: near([3.4, -2.6, 2.1], [-0.5, 4.5, 0.8], 44),
    width: 1.6, ease: easeInOut,
  },
  {
    until: T.again - 0.15,
    from: near([3.5, 3.1, 1.3], [0, 0.6, 0.95], 42),
    to: BOTH,
    width: 1.35,
  },
  { until: T.tell, from: DADA, to: DADA_CLOSE, width: 0.75, ease: easeInOut },
  { until: T.line, from: BOY, to: BOY, width: 0.8 },
  { until: T.heard, from: BOY, to: BOY, width: 0.8 },
  { until: T.go, from: BOTH, to: BOTH_CLOSE, width: 1.3 },
  {
    until: T.run + 0.5,
    from: near([1.6, 4.6, 1.5], [0, -0.6, 1.1], 44),
    to: near([1.5, 5.6, 1.7], [0, -0.6, 1], 46),
    width: 1.2,
  },
]

let lastGoal = BOY
const now: Frame & { width: number } = { from: new Vector3(), at: new Vector3(), fov: 40, width: 1 }

/** While they talk, the picture follows who is talking. */
export function shootDoubt(shot: Shot, t: number, dt: number) {
  if (t > T.run + 0.5) return runAhead(shot, t)
  followMoves(shot, MOVES, t)
  if (t >= T.line && t < T.heard) {
    const { talk, aside } = useGame.getState()
    const dadaTalks = talk.partner !== 'waiting'
    const goal = dadaTalks ? DADA_CLOSE : talk.answers || aside ? BOTH : BOY
    // The boy and Dada ji face each other. A turn from one to the other would pass an empty house, so it cuts.
    const isAcross = goal !== lastGoal && (goal === BOY || lastGoal === BOY)
    lastGoal = goal
    const k = isAcross ? 1 : 1 - Math.exp(-dt * 3.2)
    now.from.lerp(goal.from, k)
    now.at.lerp(goal.at, k)
    now.fov += (goal.fov - now.fov) * k
    Object.assign(shot, { fov: now.fov, raise: 0.13, width: goal === BOTH ? 1.25 : 0.78 })
    shot.from.copy(now.from)
    shot.at.copy(now.at)
    return
  }
  lastGoal = BOY
  now.from.copy(shot.from)
  now.at.copy(shot.at)
  now.fov = shot.fov
}

const side = new Vector3()
/** It runs up the path in front of them, looking back at their faces. */
function runAhead(shot: Shot, t: number) {
  const progress = boyProgress(t)
  pointOnPath(progress - 0.035, 0, shot.at, side)
  pointOnPath(progress + 0.085, 1.5, shot.from, side)
  shot.at.y += 1
  shot.from.y = heightAt(shot.from.x, shot.from.z) + 1.7
  Object.assign(shot, { fov: 44, raise: 0.04, width: 1, shake: 0.02 })
}
