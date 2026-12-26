import { Vector3 } from 'three'
import { FLOCK, type Sheep } from '../../cast/sheep'
import { clamp, lerp, smooth } from '../../math'
import { pointOnPath } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { angleTo, turnTo } from '../crowd'
import { T } from './timeline'

const PATH_LENGTH = 54.4
const WALK = 1
/** The little one is always last. */
export const LAMB = 5

/** How far up the path the boy is, 0 to 1. The cut hides the middle of the climb. */
export const boyProgress = (t: number) =>
  t < T.everyDay ? 0.17 + (t * WALK) / PATH_LENGTH : 0.55 + ((t - T.everyDay) * WALK) / PATH_LENGTH

/** Where each sheep goes to eat, far down the hill, and how much its way bends. */
const FAR: { x: number; z: number; turn: number; bend: number }[] = [
  { x: 0.6, z: -11.4, turn: 0.9, bend: 0.5 },
  { x: -6.6, z: -12.6, turn: 2.4, bend: -0.4 },
  { x: 7.6, z: -12.5, turn: -0.8, bend: 0.9 },
  { x: -5.4, z: -15, turn: -0.6, bend: 0.3 },
  { x: 9.2, z: -9.8, turn: 2.5, bend: -0.6 },
  { x: 4.2, z: -13.8, turn: 1.9, bend: 0.4 },
  { x: 3.2, z: -11.4, turn: 0.4, bend: -0.4 },
]
/** The little one comes right up to him. */
export const LAMB_BY_BOY = { x: -0.62, z: -1.95 }

function makeRoute(home: Sheep, i: number) {
  const far = FAR[i]
  const length = Math.hypot(far.x - home.x, far.z - home.z)
  return { home, far, length, side: { x: (home.z - far.z) / length, z: (far.x - home.x) / length } }
}
const LEAVING = FLOCK.map(makeRoute)
const toBoy = angleTo(BOY_SPOT.x - LAMB_BY_BOY.x, BOY_SPOT.z - LAMB_BY_BOY.z)
const COMING = FLOCK.map((home, i) => makeRoute(i === LAMB ? { ...home, ...LAMB_BY_BOY, turn: toBoy } : home, i))
/** In metres a second, on average. */
const TROT = 2.9
/** They don't all start at once. */
const late = (i: number) => ((i * 3) % 7) * 0.12

/** How far from the boy a sheep is: 0 beside him, 1 far down the hill. */
function awayness(i: number, t: number) {
  if (t < T.heard) return smooth(T.you + 1.2 + i * 0.35, T.far - 2.4 + i * 0.35, t)
  const start = T.follow + 0.85 + late(i)
  if (i !== LAMB) return 1 - smooth(start, start + COMING[i].length / TROT, t)
  return 1 - 0.55 * smooth(start, T.nap, t) - 0.45 * smooth(T.wake, T.wake + 3, t)
}

const step = 0.04

function onRoute(i: number, t: number): Sheep {
  const { home, far, length, side } = (t < T.heard ? LEAVING : COMING)[i]
  const at = (away: number) => {
    const bend = Math.sin(away * Math.PI) * far.bend
    return { x: lerp(home.x, far.x, away) + side.x * bend, z: lerp(home.z, far.z, away) + side.z * bend }
  }
  const away = awayness(i, t)
  const here = at(away)
  const isLeaving = t < T.heard
  const [near, next] = [at(clamp(away - 0.01)), at(clamp(away + 0.01))]
  const outward = angleTo(next.x - near.x, next.z - near.z)
  const pace = (Math.abs(awayness(i, t + step) - awayness(i, t - step)) * length) / (2 * step)
  // It turns before it goes, and again when it gets there.
  const started = isLeaving ? smooth(0, 0.05, away) : smooth(T.follow + 0.5, T.follow + 1, t - late(i))
  const arrived = isLeaving ? smooth(0.93, 1, away) : smooth(0.08, 0, away)
  const [from, along, to] = isLeaving
    ? [home.turn, outward, far.turn]
    : [far.turn, outward + Math.PI, home.turn]
  const turn = arrived > 0 ? turnTo(along, to, arrived) : turnTo(from, along, started)
  const nap = i === LAMB ? smooth(T.nap - 0.3, T.nap + 0.7, t) * (1 - smooth(T.wake - 0.1, T.wake + 0.1, t)) : 0
  return { ...here, turn, size: home.size, pace, walked: (isLeaving ? away : 1 - away) * length, nap }
}

const point = new Vector3()
const direction = new Vector3()

/** Two by two behind the boy, with the little one hurrying after. */
function onPath(i: number, t: number): Sheep {
  const place = i === LAMB ? 6 : i > LAMB ? i - 1 : i
  const behind = 1.5 + place * 0.85 + (i === LAMB ? 0.5 + Math.sin(t * 1.3) * 0.3 : 0)
  const lane = (place % 2 ? 0.5 : -0.5) + Math.sin(t * 0.9 + i * 2) * 0.12
  pointOnPath(boyProgress(t) - behind / PATH_LENGTH, lane, point, direction)
  const pace = i === LAMB ? WALK * 1.25 : WALK
  return {
    x: point.x, z: point.z, turn: angleTo(direction.x, direction.z), size: FLOCK[i].size, pace, walked: t * pace + i,
  }
}

export function flockAt(t: number) {
  if (t >= T.alone) return FLOCK
  return FLOCK.map((_, i) => (t < T.you ? onPath(i, t) : onRoute(i, t)))
}
