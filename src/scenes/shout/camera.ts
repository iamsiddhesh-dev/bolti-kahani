import { Vector3 } from 'three'
import { easeInOut, easeOut, lerp, smooth } from '../../math'
import { frame, glide, type Shot } from '../../stage/shot'
import { onGround, pointOnPath } from '../../world/ground'
import { BOY_SPOT, WOLF_SPOT } from '../../world/places'
import { T } from './timeline'
import { runProgress } from './villagers'

const H = BOY_SPOT.y

// The opening: from over the village, up the hill, to the bored boy.
const OPENING = [new Vector3(17, 8.5, -45), new Vector3(10, 13, -19), new Vector3(2.5, H + 1.55, -5.6)]
const VILLAGE_LOOK = new Vector3(-2, 5, -28)
const BOY_LOOK = new Vector3(-0.1, H + 0.82, -1.2)

const WAITING = { from: OPENING[2], at: BOY_LOOK, fov: 36 }
const LEANING_IN = { from: new Vector3(1.75, H + 1.3, -4.5), at: BOY_LOOK, fov: 34 }
const SHOUTING = { from: LEANING_IN.from.clone().lerp(BOY_LOOK, 0.2), at: BOY_LOOK, fov: 37 }
const BEHIND_BOY = frame([1.9, H + 2.5, 3.3], [-0.6, H + 0.4, -14], 46)
const OVER_VILLAGE = frame([1.6, 4.4, -33.5], [-3, 1.2, -47.5], 50)
const VILLAGE_JUMPS = frame([-0.9, 1.9, -39.3], [-2.2, 1.25, -47.5], 42)
const CLIMB_START = frame([-8.5, 7.6, -27], [4, 5.4, -17], 36)
const CLIMB_END = frame([-9.5, 11.2, -19], [-0.5, 8.4, -7], 34)
const CROWD_WIDE = frame([-5.4, H + 2.3, 4], [1, H + 0.2, -7], 46)
const CROWD_CLOSE = frame([-3.6, H + 1.75, 3.1], [0.5, H + 0.85, -3.6], 40)
const LAUGH_WIDE = frame([1.15, H + 1, -3.7], [-0.12, H + 0.72, -1.2], 40)
const LAUGH_CLOSE = frame([0.95, H + 0.95, -3.45], [-0.12, H + 0.72, -1.2], 35)

const wolf = onGround(WOLF_SPOT.x, WOLF_SPOT.z).add(new Vector3(0, 0.75, 0))
const WOOD = {
  from: onGround(-7.2, -5.6).add(new Vector3(0, 1.9, 0)),
  at: wolf.clone().add(new Vector3(0.8, 0.3, 0)),
  fov: 36,
}
const WOLF = { from: onGround(-10.6, -7).add(new Vector3(0, 1.35, 0)), at: wolf, fov: 30 }

const direction = new Vector3()
const runners = new Vector3()

/** How far through a part of the scene we are, 0 to 1. */
const through = (t: number, from: number, to: number) => (t - from) / (to - from)

function openingShot(shot: Shot, t: number) {
  const k = easeInOut(Math.min(1, t / (T.ready - 0.1)))
  const rest = 1 - k
  shot.from
    .set(0, 0, 0)
    .addScaledVector(OPENING[0], rest * rest)
    .addScaledVector(OPENING[1], 2 * rest * k)
    .addScaledVector(OPENING[2], k * k)
  shot.at.lerpVectors(VILLAGE_LOOK, BOY_LOOK, smooth(0, 0.8, k))
  shot.fov = lerp(50, 36, k)
}

/** Runs backwards in front of the villagers, low to the ground. */
function runShot(shot: Shot, t: number, dt: number) {
  const progress = runProgress(t)
  const k = through(t, T.run, T.climb)
  pointOnPath(progress + lerp(0.062, 0.085, k), lerp(-1.9, 1.5, k), shot.from, direction)
  shot.from.y += lerp(0.55, 1.2, k)
  pointOnPath(progress - 0.03, 0, runners, direction)
  runners.y += 1
  if (k < 0.05) shot.at.copy(runners)
  else shot.at.lerp(runners, 1 - Math.exp(-dt * 9))
  shot.fov = 50
  shot.shake = 0.06
}

function climbShot(shot: Shot, t: number, isTall: boolean) {
  glide(shot, through(t, T.climb, T.arrive), CLIMB_START, CLIMB_END)
  // A tall screen only has room for the runners, so follow them closely.
  pointOnPath(runProgress(t) + (isTall ? -0.045 : 0.02), 0, runners, direction)
  shot.at.lerp(runners, isTall ? 0.92 : 0.55)
  shot.at.y += 1
}

export function shootShout(shot: Shot, t: number, dt: number, isTall: boolean) {
  shot.shake = 0
  shot.raise = 0
  shot.width = t > T.follow && t < T.laugh ? 0.92 : 0.72
  if (t < T.follow) shot.raise = isTall ? 0.15 : 0.12
  if (t > T.wolf) shot.raise = 0.06

  if (t < T.ready) {
    openingShot(shot, t)
  } else if (t < T.heard) {
    glide(shot, through(t, T.ready, T.heard), WAITING, LEANING_IN)
  } else if (t < T.follow) {
    glide(shot, (t - T.heard) / 0.35, LEANING_IN, SHOUTING, easeOut)
    shot.shake = 0.05
  } else if (t < T.village) {
    glide(shot, through(t, T.follow, T.village), BEHIND_BOY, OVER_VILLAGE)
  } else if (t < T.run) {
    glide(shot, through(t, T.village, T.run), OVER_VILLAGE, VILLAGE_JUMPS, easeOut)
  } else if (t < T.climb) {
    runShot(shot, t, dt)
  } else if (t < T.arrive) {
    climbShot(shot, t, isTall)
  } else if (t < T.laugh) {
    glide(shot, through(t, T.arrive, T.laugh), CROWD_WIDE, CROWD_CLOSE, easeOut)
  } else if (t < T.wolf) {
    glide(shot, through(t, T.laugh, T.wolf), LAUGH_WIDE, LAUGH_CLOSE)
  } else {
    glide(shot, (t - T.wolf) / 4, WOOD, WOLF)
  }
}
