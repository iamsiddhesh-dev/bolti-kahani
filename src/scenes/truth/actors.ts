import { Group } from 'three'
import { makeBush } from '../../cast/bush'
import type { Actors, Company } from '../../cast/company'
import type { SheepMood } from '../../cast/sheep'
import { clamp, smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { clock } from '../clock'
import { moveBoy } from './boy'
import { T } from './timeline'
import { moveVillagers } from './villagers'

/** Something moves in here at the end, and walks out in the next scene. */
export const WOLF_BUSH = { x: -3.7, z: 1.9 }
const SHEEP_LOOKED_UNDER = 2

/** One sheep gets a surprise when a man looks under it. */
function sheepMood(t: number): SheepMood {
  const surprise = Math.sin(clamp((t - 0.9) / 0.8) * Math.PI)
  return { alert: t < T.ask || t > T.rustle, fright: (i) => (i === SHEEP_LOOKED_UNDER ? surprise * 0.7 : 0) }
}

export function stageTruth(company: Company): Actors {
  const { boy, villagers, wolf, sheep, shadows } = company
  const bush = makeBush(WOLF_BUSH.x, WOLF_BUSH.z, 1.3)
  const group = new Group()
  group.add(bush.mesh)

  function update(now: number, dt: number) {
    const { t } = clock
    const showBoy = t > T.stare && (t < T.gasp || t > T.leave)
    const showVillagers = t < T.truth || (t > T.gasp && t < T.alone)
    boy.root.visible = showBoy
    wolf.root.visible = false

    shadows.clear()
    shadows.add(WOLF_BUSH.x, WOLF_BUSH.z, 0.9)
    if (showBoy) {
      moveBoy(company, t, now, dt)
      shadows.add(boy.root.position.x, boy.root.position.z, 0.3)
    }
    if (showVillagers) moveVillagers(company, t, now, dt)
    for (const { root } of villagers) {
      root.visible = showVillagers
      const { x, y, z } = root.position
      if (showVillagers) shadows.add(x, z, 0.4, Math.max(0, y - heightAt(x, z)))
    }
    const rustle = smooth(T.rustle, T.rustle + 0.15, t) * (1 - smooth(T.rustle + 0.6, T.rustle + 0.8, t))
    const again = smooth(T.rustle + 1.3, T.rustle + 1.4, t) * (1 - smooth(T.rustle + 2, T.rustle + 2.3, t))
    bush.shake(now, rustle + again)
    sheep.update(now, sheepMood(t))
  }
  return { group, update }
}
