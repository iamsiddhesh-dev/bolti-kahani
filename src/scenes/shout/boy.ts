import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, lerp, smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { callOut, SIDES } from '../callOut'
import { SEAT_Z, sitBored } from '../sitting'
import { T } from './timeline'

/** Bored on his stone, he gets an idea, stands up, waits, shouts, jumps with joy, then laughs at everyone. */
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

  const idea = smooth(T.idea, T.idea + 0.25, t)
  if (sitting > 0) {
    sitBored(boy, now, sitting, sitting * (1 - idea))
    if (idea > 0) getIdea()
    else sigh()
  }
  lookAround()
  callOut({ boy, face }, t, now, { speak: T.speak, heard: T.heard, done: T.follow + 0.2 })
  const jumping = t > T.climb - 1 && t < T.arrive
  if (jumping) root.position.y += Math.abs(Math.sin(now * 7)) * 0.2
  laugh()
  return { sitting }

  function sigh() {
    const breath = smooth(2, 2.6, t) * (1 - smooth(2.6, 3.4, t))
    root.scale.y = 1 + breath * 0.04
    boy.turnHead(0, -0.12 * breath)
    if (t > 2.6 && t < 3.3) face.openMouth(0.14)
  }

  /** One hand goes up, and he grins like someone with a secret. */
  function getIdea() {
    const pop = Math.sin(clamp((t - T.idea) / 0.4) * Math.PI)
    root.position.y += pop * 0.09
    boy.turnHead(Math.sin(now * 3) * 0.12 * idea * sitting, -0.16 * idea * sitting)
    boy.reach('ArmR', new Vector3(-0.27, 1.72 * size, 0.16), new Vector3(-1, 0.6, 0), idea * sitting)
    boy.reach('ArmL', new Vector3(0.13, 0.98 * size, 0.27), new Vector3(0.7, 0.5, 0.1), idea * sitting)
    face.openMouth(0.45 * sitting, 1)
    face.shutEyes(false)
  }

  function lookAround() {
    const waiting = standing * (1 - smooth(T.speak + 0.3, T.speak + 0.6, t))
    boy.turnHead(waiting * (Math.sin(now * 1.1) * 0.35 + 0.1), waiting * 0.03)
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
