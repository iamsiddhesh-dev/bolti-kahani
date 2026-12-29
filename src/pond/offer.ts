import type { Company } from '../cast/company'
import { easeInOut, smooth } from '../math'
import { nod } from '../scenes/crowd'
import { followMoves, type Move, type Shot } from '../stage/shot'
import { voice } from '../speech/voice'
import type { AxeKind } from './axe'
import { FAIRY_AT, MAN_AT, moveLips, shakeHead, stageAtPond, TO_FAIRY, TO_MAN, VIEW } from './scene'

type Times = { rise: number; ask: number; line: number; speak: number; heard: number; glad: number; dive: number; end: number }

/** The fairy comes up with an axe that is not his. He says no, she is glad, and she goes down again. */
export const stageOffer = (company: Company, kind: AxeKind, T: Times) =>
  stageAtPond(company, ({ woodcutter: man, fairy, axes, water, drops, shadows }, t, now, dt) => {
    man.stand(MAN_AT.x, MAN_AT.z, TO_FAIRY, now, dt)
    shadows.add(MAN_AT.x, MAN_AT.z, 0.36)
    const no = smooth(T.heard, T.heard + 0.35, t) * (1 - smooth(T.glad, T.glad + 0.4, t))
    man.rig.turnHead(shakeHead(t - T.heard - 0.1), 0)
    man.refuse(no, now)
    man.face.openMouth(t < T.heard ? voice.level * 0.4 : 0.3 * no)

    const up = smooth(T.rise, T.rise + 1.6, t) * (1 - smooth(T.dive, T.dive + 0.75, t))
    water.glow(FAIRY_AT.x, FAIRY_AT.z, Math.max(up, smooth(0, T.rise, t) * (1 - smooth(T.dive, T.dive + 0.9, t))))
    if (up > 0) {
      const axe = axes[kind]
      fairy.place(FAIRY_AT.x, FAIRY_AT.z, TO_MAN, up, now, dt)
      fairy.offer(axe, 1, now)
      axe.update(now, up)
      nod(fairy.rig, t - T.glad)
      moveLips({ fairy }, 0.6 + 0.8 * smooth(T.glad, T.glad + 0.2, t))
    }
    const isUnder = t > T.dive
    const since = isUnder ? t - T.dive - 0.35 : t - T.rise - 0.4
    drops.splash(0, FAIRY_AT.x, FAIRY_AT.z, since, 1.1)
    water.ring(0, FAIRY_AT.x, FAIRY_AT.z, since, since > 0 ? 1 : 0)
  })

/** She comes up, we see her and the axe, and only when he says no we see him. */
export function shootOffer({ ask, line, heard, glad, dive, end }: Times) {
  const { over, overClose, fairy, fairyClose, manSpeaks } = VIEW
  const moves: Move[] = [
    { until: ask - 0.2, from: over, to: overClose, width: 0.55, ease: easeInOut },
    { until: line, from: fairy, to: fairyClose, width: 0.5, ease: easeInOut },
    { until: heard, from: fairyClose, to: fairyClose, width: 0.5, raise: 0.13 },
    { until: glad, from: manSpeaks, to: manSpeaks, width: 0.5, raise: 0.12 },
    { until: dive, from: fairyClose, to: fairyClose, width: 0.5 },
    { until: end, from: overClose, to: over, width: 0.55, ease: easeInOut },
  ]
  return (shot: Shot, t: number) => followMoves(shot, moves, t)
}
