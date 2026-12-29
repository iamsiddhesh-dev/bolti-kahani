import { Quaternion, Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, lerp, smooth } from '../../math'
import { FAIRY_AT, MAN_AT, moveLips, stageAtPond, TO_FAIRY, TO_MAN } from '../../pond/scene'
import { WATER } from '../../pond/shore'
import { voice } from '../../speech/voice'
import { T } from './timeline'

const FALLS_AT = { x: 19.6, z: -43.6 }
const HOW_HIGH = 0.75
const SPIN_AXIS = new Vector3(1, 0, 0.3).normalize()

export function stageFell(company: Company) {
  const hand = new Vector3()
  const spin = new Quaternion()

  return stageAtPond(company, ({ woodcutter: man, fairy, axes, water, drops, shadows }, t, now, dt) => {
    const { x, z } = MAN_AT
    man.stand(x, z, TO_FAIRY, now, dt)
    shadows.add(x, z, 0.36)

    if (t < T.splash) {
      man.hold(axes.old, 1)
      axes.old.update(now, 0)
      // He looks round at the child: that's you!
      man.rig.turnHead(0.3 * smooth(T.you, T.you + 0.4, t) * (1 - smooth(T.slip - 0.6, T.slip - 0.2, t)), 0)
      man.face.openMouth(0.2 * smooth(T.you + 0.2, T.you + 0.5, t) * (1 - smooth(T.slip, T.slip + 0.1, t)), 0.8)
    }
    if (t > T.slip && t < T.splash) {
      const k = clamp((t - T.slip) / (T.splash - T.slip))
      // His empty hands go after it. They start where he held it.
      const reaches = smooth(0, 0.4, k)
      man.stand(x, z, TO_FAIRY, now, 0)
      man.hold(axes.old, 1, { amount: 1 - reaches })
      man.ask(reaches, now)
      man.face.openMouth(0.7 * smooth(0, 0.3, k))
      // The axe leaves from the hand as it was.
      const { position, quaternion } = axes.old.group
      hand.copy(position)
      // It spins slowly at first, or its head would go through him.
      quaternion.premultiply(spin.setFromAxisAngle(SPIN_AXIS, -k * k * Math.PI * 2.4))
      position.set(
        lerp(hand.x, FALLS_AT.x, k),
        lerp(hand.y, WATER - 0.35, k * k) + Math.sin(k * Math.PI) * HOW_HIGH,
        lerp(hand.z, FALLS_AT.z, k),
      )
    }
    drops.splash(0, FALLS_AT.x, FALLS_AT.z, t - T.splash)
    water.ring(0, FALLS_AT.x, FALLS_AT.z, t - T.splash, t > T.splash ? 1 : 0)

    if (t > T.splash) {
      const calls = smooth(T.speak + 0.05, T.speak + 0.55, t) * (1 - smooth(T.shine - 0.2, T.shine + 0.3, t))
      const worries = smooth(T.splash, T.splash + 0.25, t) * (1 - smooth(T.deep + 1.6, T.deep + 2.1, t))
      const looksDown = smooth(T.deep + 1.6, T.deep + 2.1, t) * (1 - smooth(T.line, T.line + 0.4, t))
      const amazed = smooth(T.shine + 0.2, T.shine + 0.6, t)
      man.ask(1 - smooth(T.splash, T.splash + 0.3, t), now)
      man.worry(worries)
      man.rig.bend(0.16 * looksDown)
      man.rig.turnHead(0, 0.2 * looksDown + 0.08 * amazed)
      man.face.openMouth(Math.max(0.45 * worries, 0.4 * amazed))
      if (calls > 0) man.call(calls, now, t < T.heard ? 0.3 + voice.level * 0.6 : 1)
    }

    const up = smooth(T.rise, T.rise + 1.7, t)
    water.glow(FAIRY_AT.x, FAIRY_AT.z, smooth(T.shine, T.shine + 0.9, t) * lerp(1.6, 1, up))
    if (t < T.rise) return
    fairy.place(FAIRY_AT.x, FAIRY_AT.z, TO_MAN, up, now, dt)
    fairy.greet(smooth(T.fairy - 0.2, T.fairy + 0.3, t) * (1 - smooth(T.end - 0.7, T.end - 0.2, t)), now)
    moveLips({ fairy }, smooth(T.rise + 1.2, T.rise + 1.7, t))
    drops.splash(1, FAIRY_AT.x, FAIRY_AT.z, t - T.rise - 0.25, 1.2)
    water.ring(1, FAIRY_AT.x, FAIRY_AT.z, t - T.rise - 0.2, 1)
  })
}
