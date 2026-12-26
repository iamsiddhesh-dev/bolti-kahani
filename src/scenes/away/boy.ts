import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, smooth } from '../../math'
import { pointOnPath } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { callOut, SIDES } from '../callOut'
import { angleTo, turnTo } from '../crowd'
import { BESIDE_BOY, END_BOY, STONE, TO_WOLF } from './spots'
import { T } from './timeline'

const TO_CAMERA = -0.25
const point = new Vector3()
const direction = new Vector3()

/** He runs for help, then stands in front of everyone and sends the wolf away. */
export function moveBoy(company: Company, t: number, now: number, dt: number) {
  const { boy, face } = company
  const { root } = boy
  root.scale.setScalar(1)
  face.openMouth(0)
  face.shutEyes(now % 3.7 < 0.13)
  if (t < T.hill) return runToVillage(company, t, dt)

  // He jumps on his stone to shout, and comes down when Dada ji does.
  const up = smooth(T.heard, T.heard + 0.25, t) * (1 - smooth(T.well - 0.7, T.well - 0.45, t))
  const isOver = t > T.gone
  const atEnd = t > T.safe
  root.position.lerpVectors(BOY_SPOT, STONE, up)
  root.position.y += Math.sin(up * Math.PI) * 0.25
  if (atEnd) root.position.copy(END_BOY)
  const toDada = angleTo(BESIDE_BOY.x - root.position.x, BESIDE_BOY.z - root.position.z)
  const praised = smooth(T.well - 0.3, T.well + 0.2, t)
  root.rotation.y = atEnd ? TO_CAMERA : turnTo(TO_WOLF, toDada, praised * 0.55)

  const waving = t > T.bye
  boy.play(waving ? 'Wave' : 'Idle', { fade: 0.25, speed: 1.1 })
  boy.update(dt)

  if (!isOver) beBrave()
  callOut({ boy, face }, t, now, { speak: T.speak, heard: T.heard, done: T.hit + 0.3 })
  const joy = smooth(T.gone, T.gone + 0.1, t) * (1 - smooth(T.well - 0.5, T.well - 0.2, t))
  if (joy > 0) cheer()
  if (praised > 0 && !atEnd) {
    boy.turnHead(0.45, -0.3)
    face.openMouth(0.25, 0.9)
  }
  if (atEnd) face.openMouth(0.3, 0.9)

  /** Fists on his hips, chin up. */
  function beBrave() {
    const size = boy.person.height!
    const ready = 1 - smooth(T.speak, T.speak + 0.4, t)
    for (const { arm, side } of SIDES) {
      const hip = new Vector3(side * 0.2 * size, 1 * size, 0.05)
      boy.reach(arm, hip, new Vector3(side * 1.3, 1.1 * size, -0.4), ready)
    }
    boy.turnHead(0, -0.08 * ready)
  }

  function cheer() {
    root.position.y += Math.abs(Math.sin(now * 7)) * 0.28 * joy
    face.openMouth(0.7 * joy, 0.6)
    for (const { arm, side } of SIDES) boy.reach(arm, new Vector3(side * 0.3, 1.5, 0.1), new Vector3(side, 1, 0), joy)
  }
}

function runToVillage({ boy, face, dust }: Company, t: number, dt: number) {
  pointOnPath(0.86 - clamp(t / T.hill) * 0.42, 0, point, direction)
  boy.root.position.copy(point)
  boy.root.rotation.y = angleTo(-direction.x, -direction.z)
  boy.play('Run', { fade: 0.1, speed: 1.6 })
  boy.update(dt)
  face.openMouth(0.35)
  if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) dust.add(point, 1)
}
