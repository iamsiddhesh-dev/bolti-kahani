import { Group } from 'three'
import type { Actors, Company } from '../../cast/company'
import { HIDING } from '../../cast/sheep'
import { heightAt } from '../../world/ground'
import { clock } from '../clock'
import { makeBoy } from './boy'
import { makeVillagers } from './villagers'

export function stageDoubt(company: Company): Actors {
  const { boy, villagers, wolf, sheep, shadows, dust, bush } = company
  const crowd = makeVillagers(company)
  const moveBoy = makeBoy(company)
  const group = new Group()
  group.add(crowd.group)
  let lastTime = 0

  function update(now: number, dt: number) {
    const { t } = clock
    if (Math.abs(t - lastTime) > 0.3) dust.clear()
    lastTime = t
    company.placeSheep(HIDING)
    wolf.root.visible = bush.mesh.visible = false
    boy.root.visible = true
    for (const { root } of villagers) root.visible = true

    moveBoy(t, now, dt)
    crowd.update(t, now, dt)

    shadows.clear()
    for (const { root } of [boy, ...villagers]) {
      const { x, y, z } = root.position
      shadows.add(x, z, root === boy.root ? 0.3 : 0.4, Math.max(0, y - heightAt(x, z)))
    }
    sheep.update(now, { alert: true, fright: () => 0 })
  }
  return { group, update }
}
