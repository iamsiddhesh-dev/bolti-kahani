import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, easeOut, lerp, smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { angleTo, turnTo } from '../crowd'
import { spot, TO_WOLF, WOLF_AHEAD } from './spots'
import { T } from './timeline'

const TUMBLE = 0.75
const MIDDLE = 0.42 // how high the middle of his body is

/** How far he has run. He slides a little when he falls, lies there, then runs again. */
function wolfRan(t: number) {
  const first = clamp((t - T.run) / (T.trip - T.run))
  const slide = easeOut(clamp((t - T.trip) / TUMBLE))
  const again = Math.max(0, t - T.up - 0.35)
  return first ** 1.5 * 3.6 + slide * 1.5 + again * 4 + again ** 2 * 2.5
}

/** He bends round the bush as he goes. */
export function wolfAt(t: number): Vector3 {
  const ran = wolfRan(t)
  return spot(smooth(0, 3.5, ran) * 1.6, WOLF_AHEAD + ran)
}

export function moveWolf({ wolf, dust }: Company, t: number, now: number, dt: number) {
  const { root } = wolf
  const { x, y, z } = wolfAt(t)
  const next = wolfAt(Math.max(t, T.run) + 0.1)
  const here = wolfAt(Math.max(t, T.run))
  const away = angleTo(next.x - here.x, next.z - here.z)
  const lying = smooth(T.trip + 0.5, T.trip + TUMBLE, t) * (1 - smooth(T.up, T.up + 0.3, t))

  root.rotation.order = 'YXZ'
  root.position.set(x, y - 0.02, z)
  const isDown = t > T.trip && t < T.up + 0.35
  const heading = isDown ? angleTo(spot(1.6, 9).x - spot(1.6, 8).x, spot(1.6, 9).z - spot(1.6, 8).z) : away
  root.rotation.set(0, turnTo(TO_WOLF + Math.PI, heading, smooth(T.hit + 0.3, T.run + 0.15, t)), 0)

  const galloping = (t > T.run - 0.1 && t < T.trip + 0.3) || t > T.up + 0.3
  if (galloping) wolf.play('Gallop', { fade: 0.12, speed: 1.15 })
  else if (t > T.hit) wolf.play('Idle', { fade: 0.15 })
  else wolf.play('Idle_2_HeadLow', { fade: 0.5 })
  wolf.update(dt)

  if (t < T.hit) {
    // He looks at the sheep, then at the boy.
    const sees = smooth(T.heard, T.heard + 0.2, t)
    wolf.turnHead((0.35 + Math.sin(now * 0.8) * 0.4) * (1 - sees))
  }
  getFright()
  tumble()
  if (galloping && Math.floor(t * 9) !== Math.floor((t - dt) * 9)) dust.add(root.position, 1)

  function getFright() {
    const k = clamp((t - T.hit) / 0.45)
    if (k <= 0 || k >= 1) return
    root.position.y += Math.sin(k * Math.PI) * 0.5
    root.rotation.x = -Math.sin(k * Math.PI) * 0.5
  }

  /** Head over heels, turning round the middle of his body. Then flat on his belly. */
  function tumble() {
    const k = clamp((t - T.trip) / TUMBLE)
    if (k > 0 && k < 1) {
      const turn = k * Math.PI * 2
      const lift = Math.sin(k * Math.PI) * 0.45
      const forward = new Vector3(Math.sin(heading), 0, Math.cos(heading))
      root.rotation.x = turn
      root.position.y += MIDDLE * (1 - Math.cos(turn)) + lift
      root.position.addScaledVector(forward, -MIDDLE * Math.sin(turn))
      if (k > 0.5) dust.add(root.position.clone().setY(heightAt(x, z)), 1.4)
    }
    if (lying <= 0) return
    root.position.y -= 0.42 * lying
    const dizzy = smooth(T.trip + 1, T.trip + 1.2, t)
    wolf.turnHead(Math.sin(now * lerp(5, 16, dizzy)) * 0.45 * lying, 0)
  }
}
