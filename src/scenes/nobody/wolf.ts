import type { Company } from '../../cast/company'
import { lerp, smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { BOY_SPOT, WOLF_BUSH } from '../../world/places'
import { angleTo } from '../crowd'
import { T } from './timeline'

const OUT = { x: -2.65, z: 1.15 }
const NEAREST = { x: -2.2, z: 0.75 }

/** He walks out of the bush, then comes only a little closer. He never comes near the child's turn. */
export function wolfAt(t: number) {
  const out = smooth(0.2, 2.9, t)
  const closer = smooth(T.turn, T.speak, t)
  return {
    x: lerp(lerp(WOLF_BUSH.x, OUT.x, out), NEAREST.x, closer),
    z: lerp(lerp(WOLF_BUSH.z, OUT.z, out), NEAREST.z, closer),
  }
}

export function moveWolf({ wolf }: Company, t: number, now: number, dt: number) {
  const { x, z } = wolfAt(t)
  const next = wolfAt(t + 0.1)
  const speed = Math.hypot(next.x - x, next.z - z) / 0.1
  wolf.root.position.set(x, heightAt(x, z) - 0.02, z)
  wolf.root.rotation.y = angleTo(BOY_SPOT.x - x, BOY_SPOT.z - z)

  if (t < T.speak && speed > 0.03) wolf.play('Walk', { fade: 0.4, speed: Math.max(0.35, speed * 1.1) })
  else wolf.play(Math.sin(now * 0.7) > 0 ? 'Idle_2_HeadLow' : 'Idle', { fade: 0.6 })
  wolf.update(dt)
  // He looks at the sheep, then at the boy. When the boy runs off, he looks after him.
  const leaves = smooth(T.go + 1.6, T.go + 2.4, t)
  wolf.turnHead(Math.sin(now * 1.1) * 0.3 * (1 - leaves) + 0.35 * leaves)
}
