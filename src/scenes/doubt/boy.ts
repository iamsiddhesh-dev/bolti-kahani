import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, lerp, smooth } from '../../math'
import { voice } from '../../speech/voice'
import { useGame } from '../../store'
import { pointOnPath } from '../../world/ground'
import { SIDES } from '../callOut'
import { angleTo, turnTo } from '../crowd'
import { BOY_STOPS, TO_BOY } from './spots'
import { T } from './timeline'

const STARTS = 0.36
/** A little towards the camera, so we see his face. */
const TO_DADA = TO_BOY + Math.PI - 0.4
const point = new Vector3()
const direction = new Vector3()

/** Where he is on the path. */
export function boyProgress(t: number) {
  if (t < T.stop) return lerp(STARTS, BOY_STOPS, 1 - (1 - clamp(t / T.stop)) ** 1.15)
  return BOY_STOPS + Math.max(0, t - T.run) * 0.085
}

/** He runs in, tells Dada ji with his hands and his face, and leads everyone back. */
export function makeBoy({ boy, face, dust }: Company) {
  const size = boy.person.height!
  let talks = 0
  let hopes = 0

  return function update(t: number, now: number, dt: number) {
    const { root } = boy
    const { mic, talk } = useGame.getState()
    const runsAway = t > T.run
    const runsIn = t < T.stop
    pointOnPath(boyProgress(t), 0, point, direction)
    root.scale.setScalar(1)
    root.position.copy(point)
    const alongPath = angleTo(direction.x, direction.z)
    root.rotation.y = runsIn ? alongPath + Math.PI : turnTo(TO_DADA, alongPath, smooth(T.run - 0.2, T.run + 0.15, t))
    boy.play(runsIn || runsAway ? 'Run' : 'Idle', { fade: 0.15, speed: runsIn || runsAway ? 1.5 : 1.3 })
    boy.update(dt)
    face.openMouth(runsIn || runsAway ? 0.35 : 0)
    face.shutEyes(now % 3.7 < 0.13)
    if ((runsIn || runsAway) && Math.floor(t * 8) !== Math.floor((t - dt) * 8)) dust.add(point, 1)
    if (runsIn || runsAway) return

    const here = 1 - smooth(T.run - 0.15, T.run, t)
    // Out of breath: hands on his knees, then he looks up.
    const puffed = smooth(T.stop, T.stop + 0.25, t) * (1 - smooth(T.tell - 0.4, T.tell + 0.2, t))
    const puff = Math.sin(now * 9) * puffed
    root.scale.y = 1 + puff * 0.018
    boy.bend(0.3 * puffed + puff * 0.03)
    if (puffed > 0) face.openMouth(0.25 + 0.15 * puff)

    // He talks when the child talks.
    const isTalking = mic === 'hearing' && t < T.heard
    talks += ((isTalking ? 1 : 0) - talks) * (1 - Math.exp(-dt * 8))
    const isHoping = t > T.tell && t < T.heard && !isTalking && mic !== 'speak'
    hopes += ((isHoping ? 1 : 0) - hopes) * (1 - Math.exp(-dt * 6))
    boy.turnHead(Math.sin(now * 2.3) * 0.1 * talks, -0.3 + 0.12 * puffed)
    if (talks > 0.05) face.openMouth(talks * (0.12 + voice.level * 0.75))
    root.position.y += talks * voice.level * 0.05
    for (const { arm, side } of SIDES) {
      const swing = Math.sin(now * 6 + side) * (0.05 + voice.level * 0.1)
      const open = new Vector3(side * (0.3 + swing), (1.05 + voice.level * 0.35) * size + swing, 0.24)
      boy.reach(arm, open, new Vector3(side * 1.2, 0.5, -0.1), talks)
      const knee = new Vector3(side * 0.13, 0.62 * size, 0.24)
      boy.reach(arm, knee, new Vector3(side * 1.1, 0.8, -0.2), puffed)
      // Hands together: please.
      const please = new Vector3(side * 0.035, 1.12 * size, 0.24)
      boy.reach(arm, please, new Vector3(side * 1.1, 0.5, 0), hopes * (1 - talks) * (1 - puffed))
    }
    if (talk.dadaJi === 'talking') boy.turnHead(Math.sin(now * 3) * 0.05, 0)

    const joy = smooth(T.believe, T.believe + 0.15, t) * here
    if (joy <= 0) return
    root.position.y += Math.abs(Math.sin(now * 7)) * 0.26 * joy
    face.openMouth(0.6 * joy, 0.7)
    for (const { arm, side } of SIDES) boy.reach(arm, new Vector3(side * 0.3, 1.5, 0.1), new Vector3(side, 1, 0), joy)
  }
}
