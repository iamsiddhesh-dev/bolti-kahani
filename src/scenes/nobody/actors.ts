import { Group } from 'three'
import type { Actors, Company } from '../../cast/company'
import { FLOCK, type SheepMood } from '../../cast/sheep'
import { smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { WOLF_BUSH } from '../../world/places'
import { clock } from '../clock'
import { makeFlyingWords } from '../flyingWords'
import { moveBoy } from './boy'
import { T } from './timeline'
import { makeVillagers } from './villagers'
import { moveWolf } from './wolf'

/** The sheep hide behind the boy, away from the wolf. */
const HIDING = [
  { x: 1.3, z: 0.15 }, { x: 2.1, z: -0.7 }, { x: 2.2, z: 0.55 }, { x: 3.1, z: -0.2 },
  { x: 2, z: 1.7 }, { x: 0.8, z: -0.7 }, { x: 3.2, z: 1.1 },
].map((spot, i) => ({ ...spot, turn: 2 + ((i * 0.7) % 1.1), size: FLOCK[i].size }))

export function stageNobody(company: Company): Actors {
  const { boy, villagers, wolf, sheep, shadows, dust, bush } = company
  const tea = makeVillagers(company)
  const words = makeFlyingWords(['Help!', '#ff8a1c'], ['Help!', '#ff5a2c'], { start: T.heard, gone: T.village + 0.6 })
  const group = new Group()
  group.add(tea.group, ...words.sprites)
  let lastTime = 0

  function update(now: number, dt: number) {
    const { t } = clock
    if (Math.abs(t - lastTime) > 0.3) dust.clear()
    lastTime = t
    company.placeSheep(HIDING)

    const inVillage = t > T.follow + 0.7 && t < T.quiet
    const showVillage = t > T.follow - 0.1 && t < T.quiet
    boy.root.visible = !inVillage && t < T.end - 0.1
    bush.mesh.visible = !inVillage
    // From behind the boy, only he and the empty path matter. The wolf would lean into a wide screen.
    wolf.root.visible = t < T.follow || t > T.go
    tea.group.visible = showVillage
    for (const { root } of villagers) root.visible = showVillage

    shadows.clear()
    if (!inVillage) {
      moveBoy(company, t, now, dt)
      moveWolf(company, t, now, dt)
      bush.shake(now, 1 - smooth(0.9, 1.9, t))
      const { x, y, z } = boy.root.position
      if (boy.root.visible) shadows.add(x, z, 0.3, y - heightAt(x, z))
      if (wolf.root.visible) shadows.add(wolf.root.position.x, wolf.root.position.z, 0.5)
      shadows.add(WOLF_BUSH.x, WOLF_BUSH.z, 0.9)
    }
    if (showVillage) {
      tea.update(t, now, dt)
      if (inVillage) for (const { root } of villagers) shadows.add(root.position.x, root.position.z, 0.4)
    }
    words.update(t)

    const calmer = 1 - smooth(T.quiet, T.quiet + 2, t) * 0.8
    const mood: SheepMood = {
      alert: true,
      fright: (i) => smooth(T.see, T.see + 0.3, t - i * 0.04) * calmer * (0.45 + Math.sin(now * 2 + i) * 0.2),
    }
    sheep.update(now, mood)
  }
  return { group, update }
}
