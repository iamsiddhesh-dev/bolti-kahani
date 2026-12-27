import type { Company } from '../../cast/company'
import { lerp, smooth } from '../../math'
import { FAIRY_AT, MAN_AT, moveLips, stageAtPond, TO_FAIRY, TO_MAN } from '../../pond/scene'
import { WATER } from '../../pond/shore'
import { voice } from '../../speech/voice'
import { nod, turnTo } from '../crowd'
import { T } from './timeline'
import { HOMEWARD, walkAt } from './walk'

const EXTRA = [
  { kind: 'gold', side: 1 },
  { kind: 'silver', side: -1 },
] as const

export function stageMine(company: Company) {
  return stageAtPond(company, ({ woodcutter: man, fairy, axes, water, drops, shadows }, t, now, dt) => {
    const isGoing = t > T.home
    const { x, z } = isGoing ? walkAt(t) : MAN_AT
    man.stand(x, z, isGoing ? HOMEWARD : TO_FAIRY, now, dt, isGoing ? 'Walk' : 'Idle')
    shadows.add(x, z, 0.36)

    if (isGoing) {
      man.carry(axes.old)
      for (const { kind, side } of EXTRA) man.strap(axes[kind], side)
      man.face.openMouth(0.3, 0.9)
    } else {
      const yes = smooth(T.heard, T.heard + 0.25, t) * (1 - smooth(T.all, T.all + 0.4, t))
      man.cheer(yes, now)
      if (t < T.heard) man.face.openMouth(voice.level * 0.4)
      const thanks = smooth(T.all + 0.4, T.all + 0.9, t)
      man.ask(thanks, now)
      if (thanks > 0) man.face.openMouth(0.35 * thanks, 0.6)
    }

    const up = smooth(T.rise, T.rise + 1.6, t)
    water.glow(FAIRY_AT.x, FAIRY_AT.z, Math.max(up, smooth(0, T.rise, t)) * (1 + 0.5 * smooth(T.all, T.all + 0.6, t) * (1 - smooth(T.home, T.home + 0.4, t))))
    if (up > 0) {
      fairy.place(FAIRY_AT.x, FAIRY_AT.z, isGoing ? turnTo(TO_MAN, HOMEWARD, 0.35) : TO_MAN, up, now, dt)
      if (isGoing) fairy.greet(1, now)
      else fairy.offer(axes.old, 1, now)
      nod(fairy.rig, t - T.heard - 0.6)
      moveLips({ fairy }, 1)
    }
    for (const { kind, side } of EXTRA) {
      const lift = smooth(T.all + 0.1 + (side < 0 ? 0.25 : 0), T.all + 1.2, t)
      const { group } = axes[kind]
      if (!isGoing && lift > 0) {
        // They come up by themselves, one on each side of her.
        const across = side * 0.56
        group.position.set(
          FAIRY_AT.x + Math.cos(TO_MAN) * across + Math.sin(TO_MAN) * 0.25,
          WATER + lerp(-1, 0.28, lift) + Math.sin(now * 1.4 + side) * 0.03,
          FAIRY_AT.z - Math.sin(TO_MAN) * across + Math.cos(TO_MAN) * 0.25,
        )
        group.rotation.set(0, TO_MAN + (side > 0 ? 0 : Math.PI) + Math.sin(now * 0.9 + side) * 0.18, 0)
        group.visible = true
        water.ring(1 + (side + 1) / 2, group.position.x, group.position.z, t - T.all - 0.2, 0.7)
      }
      axes[kind].update(now, isGoing ? 0.7 : lift)
    }
    axes.old.update(now, isGoing ? 0 : up)
    const since = t < T.all ? t - T.rise - 0.4 : t - T.all - 0.3
    drops.splash(0, FAIRY_AT.x, FAIRY_AT.z, since, 1.1)
    water.ring(0, FAIRY_AT.x, FAIRY_AT.z, isGoing ? now % 3.2 : since, isGoing ? 0.4 : since > 0 ? 1 : 0)
  })
}
