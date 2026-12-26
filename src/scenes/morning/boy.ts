import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { smooth } from '../../math'
import { heightAt, onGround, pointOnPath } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { callOut, SIDES } from '../callOut'
import { angleTo } from '../crowd'
import { SEAT_Z, sitBored } from '../sitting'
import { boyProgress, LAMB_BY_BOY } from './flock'
import { T } from './timeline'

/** Where he says hello, as on the first screen. */
const HELLO = onGround(1.15, -0.4)
const TO_CHILD = -0.45
const TO_VILLAGE = Math.PI
const direction = new Vector3()

/** Goes up to 1 and back to 0 between two times. */
const during = (t: number, from: number, to: number) => smooth(from, from + 0.3, t) * (1 - smooth(to - 0.3, to, t))

/** He walks up, says hello to the child, calls his sheep, and then he has nothing to do. */
export function moveBoy({ boy, face }: Company, t: number, now: number, dt: number) {
  const { root } = boy
  const size = boy.person.height!
  const sitting = t >= T.alone ? 1 : 0
  root.scale.setScalar(1)
  face.openMouth(0)
  face.shutEyes(now % 3.7 < 0.13)

  if (t < T.you) walk()
  else if (t < T.far) sayHello()
  else if (t < T.alone) callSheep()
  else beBored()
  return { sitting }

  function walk() {
    pointOnPath(boyProgress(t), 0, root.position, direction)
    root.rotation.y = angleTo(direction.x, direction.z)
    boy.play('Walk', { speed: 1.25 })
    boy.update(dt)
    boy.turnHead(Math.sin(now * 0.8) * 0.2, -0.05)
    face.openMouth(0.12, 0.9)
  }

  function sayHello() {
    const since = t - T.you
    root.position.copy(HELLO)
    root.rotation.y = since < 0.35 ? TO_VILLAGE : TO_CHILD
    boy.play(since > 0.5 && since < 2.2 ? 'Wave' : 'Idle', { fade: 0.35, speed: 1 })
    boy.update(dt)
    boy.turnHead(0, -0.08)
    face.openMouth(0.35, 0.9)

    // "You are the boy!", "when you speak", "the story moves", in English and again in Hindi.
    const you = during(t, T.you + 1.9, T.you + 3) + during(t, T.you + 5.9, T.you + 7.6)
    const speak = during(t, T.you + 3, T.you + 4.1) + during(t, T.you + 7.9, T.you + 9.3)
    const moves = during(t, T.you + 4.1, T.you + 5.6) + during(t, T.you + 9.3, T.you + 11.1)
    boy.reach('ArmR', new Vector3(-0.1, 1.3 * size, 0.6), new Vector3(-0.9, 0.4, 0.1), you)
    for (const { arm, side } of SIDES) {
      boy.reach(arm, new Vector3(side * 0.13, 0.85, 0.2), new Vector3(side * 1.3, 0.5, 0), speak)
      const wide = new Vector3(side * 0.5, 1.45 * size + Math.sin(now * 5) * 0.03, 0.15)
      boy.reach(arm, wide, new Vector3(side, 0.2, -0.3), moves)
    }
    if (speak > 0.3) face.openMouth(0.4 + Math.abs(Math.sin(now * 9)) * 0.4)
    root.position.y += moves * Math.abs(Math.sin(now * 5)) * 0.06
  }

  function callSheep() {
    root.position.copy(BOY_SPOT)
    const facesUs = t > T.line && t < T.follow
    const toLamb = angleTo(LAMB_BY_BOY.x - BOY_SPOT.x, LAMB_BY_BOY.z - BOY_SPOT.z)
    root.rotation.y = t > T.wake + 2.3 ? toLamb : TO_VILLAGE - (facesUs ? 0.42 : 0)
    const isGlad = t > T.after
    boy.play(isGlad && t < T.wake + 2.5 ? 'Wave' : 'Idle', { fade: 0.3, speed: 1.3 })
    boy.update(dt)

    // A hand over his eyes: where did they go? Then he looks back at the child.
    const looking = during(t, T.far + 0.2, T.far + 2) + during(t, T.far + 3, T.line - 0.2)
    boy.reach('ArmR', new Vector3(-0.09, 1.76 * size, 0.24), new Vector3(-0.9, 1.4, 0.3), looking)
    boy.turnHead(looking * Math.sin(now * 1.6) * 0.45, 0)
    boy.turnHead(during(t, T.far + 1.9, T.far + 3.1) * -0.9)
    if (facesUs) boy.turnHead(Math.sin(now * 1.1) * 0.25 * (1 - smooth(T.speak, T.speak + 0.3, t)), 0)
    callOut({ boy, face }, t, now, { speak: T.speak, heard: T.heard, done: T.follow + 0.4 })
    if (!isGlad) return
    // He is happy, and when the little one is there he pats its head.
    const pats = smooth(T.wake + 2.7, T.wake + 3.2, t)
    face.openMouth(0.5 - pats * 0.2, 0.9)
    root.position.y += Math.abs(Math.sin(now * 6)) * 0.14 * (1 - pats)
    boy.bend(0.35 * pats)
    boy.turnHead(0, 0.15 * pats)
    const head = new Vector3(-0.02, 0.58 + Math.sin(now * 7) * 0.035, 0.42)
    boy.reach('ArmR', head, new Vector3(-0.8, 0.7, -0.1), pats)
  }

  function beBored() {
    root.position.set(BOY_SPOT.x, heightAt(BOY_SPOT.x, SEAT_Z) - 0.3, SEAT_Z)
    root.rotation.y = TO_VILLAGE - 0.15
    boy.play('Idle', { fade: 0.3, speed: 0.8 })
    boy.update(dt)
    const yawn = smooth(T.yawn, T.yawn + 0.6, t) * (1 - smooth(T.yawn + 1.6, T.yawn + 2.1, t))
    sitBored(boy, now, 1)
    if (yawn <= 0) return
    // He stretches one arm, and the other hand goes to his mouth.
    root.scale.y = 1 + yawn * 0.03
    boy.turnHead(0.1 * yawn, -0.42 * yawn)
    boy.reach('ArmL', new Vector3(0.42, 1.95 * size, 0), new Vector3(1, 1, -0.2), yawn)
    face.openMouth(yawn * 0.95)
    if (yawn > 0.45) face.shutEyes(true)
  }
}
