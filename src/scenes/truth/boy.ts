import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, smooth } from '../../math'
import { voice } from '../../speech/voice'
import { BOY_SPOT } from '../../world/places'
import { T } from './timeline'

const SIDES = [
  { arm: 'ArmL', side: 1 },
  { arm: 'ArmR', side: -1 },
] as const

/** He stops laughing, looks at his feet, tells the truth, and is left alone. */
export function moveBoy({ boy, face }: Company, t: number, now: number, dt: number) {
  const { root } = boy
  const size = boy.person.height!
  root.position.copy(BOY_SPOT)
  root.scale.setScalar(1)
  root.rotation.y = Math.PI - 0.12
  face.openMouth(0)
  face.shutEyes(now % 3.7 < 0.13)

  const waving = t > T.leave + 1 && t < T.leave + 3.2
  boy.play(waving ? 'Wave' : 'Idle', { fade: 0.35, speed: waving ? 0.9 : 1 })
  boy.update(dt)

  laugh()
  feelBad()
  beAlone()

  function laugh() {
    const laughing = 1 - smooth(T.stare + 0.4, T.stare + 0.9, t)
    if (laughing <= 0) return
    const shake = Math.abs(Math.sin(now * 8.5)) * laughing
    root.position.y += shake * 0.06
    boy.turnHead(0, -0.2 * laughing + shake * 0.1)
    for (const { arm, side } of SIDES) {
      const belly = new Vector3(side * 0.08 * size, 1.1 * size, 0.17 * size)
      boy.reach(arm, belly, new Vector3(side * 1.1, 0.7, -0.2), laughing)
    }
  }

  /** Hands behind his back and eyes down. A voice starts: he looks up. The line is heard: a shy smile. */
  function feelBad() {
    const shy = smooth(T.stare + 0.8, T.stare + 1.2, t) * (1 - smooth(T.leave + 0.2, T.leave + 0.8, t))
    if (shy <= 0) return
    const lookUp = smooth(T.speak, T.speak + 0.7, t)
    const speaking = t > T.speak + 0.05 && t < T.heard
    const saying = smooth(T.heard, T.heard + 0.1, t) * (1 - smooth(T.heard + 0.9, T.heard + 1.1, t))
    const oops = smooth(T.heard + 0.1, T.heard + 0.4, t)
    const glance = Math.max(0, Math.sin(now * 0.9)) ** 6 // one quick look at them now and then
    const down = (0.42 - glance * 0.4) * (1 - lookUp)

    root.rotation.y += Math.sin(now * 1.3) * 0.14 * shy * (1 - lookUp)
    root.scale.y = 1 + (lookUp * 0.03 + voice.level * 0.02) * shy
    boy.turnHead(Math.sin(now * 0.7) * 0.12 * (1 - lookUp) * shy, (down - lookUp * 0.08) * shy)
    if (speaking) face.openMouth(0.15 + voice.level * 0.4)
    if (saying > 0) face.openMouth(saying * (0.25 + Math.abs(Math.sin(now * 10)) * 0.3), 0.6)

    for (const { arm, side } of SIDES) {
      const behind = new Vector3(side * 0.05, 0.98 * size, -0.2)
      boy.reach(arm, behind, new Vector3(side * 1.2, 1.1 * size, -0.5), shy * (1 - oops))
      // Both hands turn out: sorry!
      const out = new Vector3(side * 0.33, 1.12 * size, 0.2)
      boy.reach(arm, out, new Vector3(side * 0.5, 0.6 * size, -0.3), shy * oops)
    }
    // A foot draws in the dust.
    const draw = shy * (1 - lookUp)
    const toe = new Vector3(-0.12 * size + Math.sin(now * 2.4) * 0.05, 0.08, 0.13 + Math.cos(now * 2.4) * 0.04)
    boy.reach('LegR', toe, new Vector3(-0.14, 0.6, 1.4), draw)
  }

  /** He sighs, then hears something behind him. */
  function beAlone() {
    const sad = smooth(T.alone - 0.4, T.alone, t)
    if (sad <= 0) return
    const hears = smooth(T.rustle + 0.5, T.rustle + 0.8, t)
    const sigh = Math.sin(clamp((t - T.alone - 0.2) / 1.1) * Math.PI)
    root.scale.y = 1 + sigh * 0.025
    root.position.y += Math.sin(clamp((t - T.rustle - 0.5) / 0.25) * Math.PI) * 0.06
    boy.turnHead(0.95 * hears, 0.35 * sad * (1 - hears))
    root.rotation.y += 0.7 * hears
    if (hears > 0.1) {
      face.shutEyes(false)
      face.openMouth(0.3 * hears)
    }
  }
}
