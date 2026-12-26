import { Group, Vector3 } from 'three'
import type { Actors, Company } from '../../cast/company'
import type { SheepMood } from '../../cast/sheep'
import { Sign } from '../../cast/sign'
import { smooth } from '../../math'
import { heightAt, onGround } from '../../world/ground'
import { clock } from '../clock'
import { makeFlyingWords } from '../flyingWords'
import { moveBoy } from './boy'
import { flockAt, LAMB } from './flock'
import { T } from './timeline'

const TO_SHEEP = {
  to: [onGround(1.5, -12).setY(8.6), onGround(4.5, -12.5).setY(8.9)] as [Vector3, Vector3],
  seconds: 1.05,
  size: 0.95,
  rise: 0.7,
  apart: 0.5,
}

export function stageMorning(company: Company): Actors {
  const { boy, villagers, wolf, sheep, shadows, dust, bush } = company
  const words = makeFlyingWords(['Come', '#ff9d1c'], ['here!', '#ff6a1c'], {
    start: T.heard, gone: T.after, flight: TO_SHEEP,
  })
  const sleepSigns = [0, 1, 2].map(() => new Sign('z', '#8fd0ff'))
  const group = new Group()
  group.add(...words.sprites, ...sleepSigns.map((sign) => sign.sprite))
  let lastTime = 0
  let sinceDust = 0

  /** Heads up when the words reach them. The little one jumps when it wakes. */
  function moodAt(t: number): SheepMood {
    const jump = smooth(T.wake - 0.05, T.wake + 0.05, t) * (1 - smooth(T.wake + 0.3, T.wake + 0.5, t))
    return { alert: t > T.follow + 0.4 && t < T.after + 3, fright: (i) => (i === LAMB ? jump : 0) }
  }

  function update(now: number, dt: number) {
    const { t } = clock
    if (Math.abs(t - lastTime) > 0.3) dust.clear()
    lastTime = t
    for (const { root } of [wolf, ...villagers]) root.visible = false
    bush.mesh.visible = false
    boy.root.visible = true

    const flock = flockAt(t)
    company.walkSheep(flock)
    sheep.update(now, moodAt(t))
    const { sitting } = moveBoy(company, t, now, dt)
    const { x, y, z } = boy.root.position
    shadows.add(x, z, 0.3, Math.max(0, y - heightAt(x, z) + sitting * 0.3))
    words.update(t)

    sinceDust += dt
    if (sinceDust > 0.16) {
      sinceDust = 0
      for (const { x, z, pace = 0 } of flock) if (pace > 1.8) dust.add(onGround(x, z), 0.7)
    }

    const { x: lambX, z: lambZ, nap = 0 } = flock[LAMB]
    const above = onGround(lambX, lambZ)
    sleepSigns.forEach((sign, i) => {
      const k = (now * 0.45 + i / 3) % 1
      sign.show(
        new Vector3(above.x - 0.1 + k * 0.25, above.y + 0.72 + k * 0.6, above.z),
        (0.24 + k * 0.2) * Math.min(1, nap * 1.4),
        Math.sin(k * Math.PI),
      )
    })
  }
  return { group, update }
}
