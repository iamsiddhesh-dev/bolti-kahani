import { Vector3 } from 'three'
import type { Company } from '../cast/company'
import { smooth } from '../math'
import { voice } from '../speech/voice'

export const SIDES = [
  { arm: 'ArmL', side: 1 },
  { arm: 'ArmR', side: -1 },
] as const

type Boy = Pick<Company, 'boy' | 'face'>
type Times = { speak: number; heard: number; done: number }

/** A voice starts: he breathes in and lifts his hands. The line is heard: he shouts it. */
export function callOut({ boy, face }: Boy, t: number, now: number, { speak, heard, done }: Times) {
  const lift = smooth(speak + 0.05, speak + 0.55, t) * (1 - smooth(done, done + 0.4, t))
  if (lift <= 0) return
  const { root } = boy
  const shout = smooth(heard, heard + 0.12, t)
  const breath = lift * (1 - shout)
  const bounce = Math.abs(Math.sin((t - heard) * 8))
  const pulse = t < heard ? voice.level * 0.02 : bounce * 0.05
  root.scale.set(1 - pulse * 0.5, 1 + breath * 0.03 + shout * 0.05 + pulse, 1 - pulse * 0.5)
  root.position.y += shout * bounce * 0.1
  boy.turnHead(0, -0.1 * breath - 0.2 * shout)
  face.openMouth(t < heard ? 0.25 + voice.level * 0.4 : 0.75 + Math.sin(now * 18) * 0.15)
  for (const { arm, side } of SIDES) {
    boy.reach(arm, new Vector3(side * 0.15, 0.85, 0.2), new Vector3(side * 1.3, 0.5, 0), lift)
  }
}
