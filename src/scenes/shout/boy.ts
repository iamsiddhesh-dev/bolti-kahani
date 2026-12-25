import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, lerp, smooth } from '../../math'
import { voice } from '../../speech/voice'
import { heightAt } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { T } from './timeline'

const SEAT_Z = -0.98
const SIDES = [
  { arm: 'ArmL', side: 1 },
  { arm: 'ArmR', side: -1 },
] as const

/** Bored on his rock, he stands up, waits, shouts, jumps with joy, then laughs at everyone. */
export function moveBoy({ boy, face }: Company, t: number, now: number, dt: number) {
  const { root } = boy
  const size = boy.person.height!
  const standing = smooth(T.ready - 0.35, T.ready + 0.15, t)
  const sitting = 1 - standing

  const z = lerp(SEAT_Z, BOY_SPOT.z, standing)
  const hopUp = Math.sin(clamp((t - T.ready + 0.35) / 0.5) * Math.PI) * 0.22
  root.position.set(BOY_SPOT.x, heightAt(BOY_SPOT.x, z) + hopUp - sitting * 0.3, z)
  root.scale.setScalar(1)
  root.rotation.y = Math.PI - lerp(0.15, 0.42, standing)
  if (t > T.arrive) root.rotation.y = Math.PI - 0.1 + Math.sin(now * 0.9) * 0.25
  face.openMouth(0)
  face.shutEyes(now % 3.7 < 0.13)

  if (t < T.heard) boy.play('Idle', { fade: 0.3, speed: t > T.ready ? 1.4 : 0.8 })
  else if (t < T.arrive - 0.4) boy.play('Wave', { fade: 0.3, speed: 1.5 })
  else boy.play('Idle', { fade: 0.3, speed: 1.6 })
  boy.update(dt)

  if (sitting > 0) sitBored()
  lookAround()
  breatheAndShout()
  const jumping = t > T.climb - 1 && t < T.arrive
  if (jumping) root.position.y += Math.abs(Math.sin(now * 7)) * 0.2
  laugh()
  return { sitting }

  function sitBored() {
    const ground = heightAt(BOY_SPOT.x, BOY_SPOT.z) - root.position.y
    const swing = Math.sin(now * 2.6) * 0.09
    boy.turnHead(Math.sin(now * 0.5) * 0.28 * sitting, 0.16 * sitting)
    boy.reach('LegL', new Vector3(0.12 * size, ground + 0.07, 0.44), new Vector3(0.14, 2, 1.6), sitting)
    const footUp = ground + 0.1 + Math.max(0, swing)
    boy.reach('LegR', new Vector3(-0.12 * size, footUp, 0.4 + swing), new Vector3(-0.14, 2, 1.6), sitting)
    // Chin in one hand.
    boy.reach('ArmR', new Vector3(-0.03, 1.5 * size, 0.2), new Vector3(-0.35, 0.2, 0.9), sitting)
    boy.reach('ArmL', new Vector3(0.13, 0.98 * size, 0.27), new Vector3(0.7, 0.5, 0.1), sitting)
  }

  function lookAround() {
    const waiting = standing * (1 - smooth(T.speak + 0.3, T.speak + 0.6, t))
    boy.turnHead(waiting * (Math.sin(now * 1.1) * 0.35 + 0.1), waiting * 0.03)
  }

  /** A voice starts: he breathes in and lifts his hands. The line is heard: he shouts. */
  function breatheAndShout() {
    const lift = smooth(T.speak + 0.05, T.speak + 0.55, t) * (1 - smooth(T.follow + 0.2, T.follow + 0.6, t))
    if (lift <= 0) return
    const shout = smooth(T.heard, T.heard + 0.12, t)
    const breath = lift * (1 - shout)
    const bounce = Math.abs(Math.sin((t - T.heard) * 8))
    const pulse = t < T.heard ? voice.level * 0.02 : bounce * 0.05
    root.scale.set(1 - pulse * 0.5, 1 + breath * 0.03 + shout * 0.05 + pulse, 1 - pulse * 0.5)
    root.position.y += shout * bounce * 0.1
    boy.turnHead(0, -0.1 * breath - 0.2 * shout)
    face.openMouth(t < T.heard ? 0.25 + voice.level * 0.4 : 0.75 + Math.sin(now * 18) * 0.15)
    for (const { arm, side } of SIDES) {
      boy.reach(arm, new Vector3(side * 0.15, 0.85, 0.2), new Vector3(side * 1.3, 0.5, 0), lift)
    }
  }

  function laugh() {
    const laughing = smooth(T.arrive + 0.6, T.arrive + 1.1, t)
    if (laughing <= 0) return
    const shake = Math.abs(Math.sin(now * 8.5)) * laughing
    root.position.y += shake * 0.06
    root.scale.set(1 + shake * 0.02, 1 - shake * 0.035, 1 + shake * 0.02)
    boy.turnHead(Math.sin(now * 2) * 0.15, -0.2 * laughing + shake * 0.1)
    face.openMouth(laughing * (0.55 + shake * 0.5), 1)
    if (laughing > 0.5) face.shutEyes(true)
    // Both hands on his belly.
    for (const { arm, side } of SIDES) {
      const belly = new Vector3(side * 0.08 * size, 1.1 * size, 0.17 * size)
      boy.reach(arm, belly, new Vector3(side * 1.1, 0.7, -0.2), laughing)
    }
  }
}
