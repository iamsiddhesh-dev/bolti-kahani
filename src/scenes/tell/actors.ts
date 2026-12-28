import type { Company } from '../../cast/company'
import { smooth } from '../../math'
import { FAIRY_AT, fairyLoudness, follow, MAN_AT, moveLips, stageAtPond, TO_FAIRY, TO_MAN } from '../../pond/scene'
import { voice } from '../../speech/voice'
import { useGame } from '../../store'
import { nod } from '../crowd'
import { T } from './timeline'

export function stageTell(company: Company) {
  let thinks = 0
  let speaks = 0

  return stageAtPond(company, ({ woodcutter: man, fairy, water, drops, shadows }, t, now, dt) => {
    const { talk, aside, mic } = useGame.getState()
    const isTalkOpen = t >= T.line && t < T.heard
    const partner = isTalkOpen ? talk.partner : 'waiting' // the child may have skipped the talk
    thinks = follow(thinks, partner === 'thinking' ? 1 : 0, 9, dt)
    // He opens his hands only while the child tells her. Before that he would look like the one who asks.
    speaks = follow(speaks, isTalkOpen && partner === 'waiting' && !aside && mic === 'hearing' ? 1 : 0, 6, dt)

    man.stand(MAN_AT.x, MAN_AT.z, TO_FAIRY, now, dt)
    shadows.add(MAN_AT.x, MAN_AT.z, 0.36)
    man.ask(speaks, now)
    man.face.openMouth(speaks > 0.2 && voice.level > 0.06 ? 0.15 + voice.level * 0.5 : 0)
    nod(man.rig, t - T.look - 1.6)

    const up = 1 - smooth(T.dive, T.dive + 0.75, t)
    water.glow(FAIRY_AT.x, FAIRY_AT.z, up)
    if (up > 0) {
      fairy.place(FAIRY_AT.x, FAIRY_AT.z, TO_MAN, up, now, dt)
      const greets = smooth(T.hello - 0.3, T.hello, t) * (1 - smooth(T.hello + 1.3, T.hello + 1.7, t))
      const understands = smooth(T.look, T.look + 0.3, t) * (1 - smooth(T.dive - 0.4, T.dive, t))
      const listens = smooth(T.hello + 1.7, T.hello + 2.2, t) * (1 - thinks) * (1 - smooth(T.heard, T.look, t))
      fairy.greet(greets, now)
      fairy.wonder(thinks)
      fairy.invite(Math.max(listens * 0.85, understands), now)
      fairy.rig.turnHead(Math.sin(now * 2.2) * 0.05 * (fairyLoudness() > 0.04 ? 1 : 0), 0)
      nod(fairy.rig, t - T.look - 0.1)
      moveLips({ fairy }, 1 - thinks)
    }
    drops.splash(1, FAIRY_AT.x, FAIRY_AT.z, t - T.dive - 0.35, 0.9)
    water.ring(1, FAIRY_AT.x, FAIRY_AT.z, t > T.dive ? t - T.dive - 0.3 : now % 3.4, t > T.dive ? 1 : 0.35)
  })
}
