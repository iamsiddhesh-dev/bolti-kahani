import { Group } from 'three'
import type { Actors, Company } from '../../cast/company'
import { HIDING, type SheepMood } from '../../cast/sheep'
import { Sign } from '../../cast/sign'
import { smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { WOLF_BUSH } from '../../world/places'
import { clock } from '../clock'
import { makeFlyingWords } from '../flyingWords'
import { moveBoy } from './boy'
import { SAFE_SHEEP, WOLF_STANDS } from './spots'
import { T } from './timeline'
import { makeVillagers } from './villagers'
import { moveWolf } from './wolf'

export function stageAway(company: Company): Actors {
  const { boy, villagers, wolf, sheep, shadows, dust, bush } = company
  const crowd = makeVillagers(company)
  const wolfFace = WOLF_STANDS.clone().setY(WOLF_STANDS.y + 0.75)
  const words = makeFlyingWords(['Go away,', '#ff8a1c'], ['wolf!', '#ff5a2c'], {
    start: T.heard,
    gone: T.hit + 0.6,
    flight: { to: [wolfFace, wolfFace], seconds: 0.95, size: 0.5, rise: 0.1, apart: 0 },
  })
  const stars = [0, 1, 2].map(() => new Sign('★', '#ffd34d'))
  const group = new Group()
  group.add(crowd.cup, ...words.sprites, ...stars.map((star) => star.sprite))
  let lastTime = 0

  function seeStars(t: number, now: number) {
    const shown = smooth(T.trip + 0.75, T.trip + 0.95, t) * (1 - smooth(T.up - 0.05, T.up + 0.1, t))
    const above = wolf.bones.Head.getWorldPosition(WOLF_STANDS.clone())
    stars.forEach((star, i) => {
      const turn = now * 5 + (i * Math.PI * 2) / 3
      const at = above.clone()
      at.x += Math.cos(turn) * 0.3
      at.y += 0.42
      at.z += Math.sin(turn) * 0.3
      star.show(at, 0.24 * shown)
    })
  }

  function update(now: number, dt: number) {
    const { t } = clock
    if (Math.abs(t - lastTime) > 0.3) dust.clear()
    lastTime = t
    const isSafe = t > T.safe
    const onHill = t > T.hill
    // The camera looks over the boy's shoulder, from where they stand.
    const showVillagers = onHill && (t < T.words || t > T.run)
    company.placeSheep(isSafe ? SAFE_SHEEP : HIDING)

    boy.root.visible = true
    wolf.root.visible = t < T.gone
    bush.mesh.visible = !isSafe
    bush.shake(now, 0)
    for (const { root } of villagers) root.visible = showVillagers
    crowd.cup.visible = false

    moveBoy(company, t, now, dt)
    if (wolf.root.visible) moveWolf(company, t, now, dt)
    if (onHill) crowd.update(t, now, dt)
    words.update(t)
    seeStars(t, now)

    shadows.clear()
    const addShadow = ({ x, y, z }: { x: number; y: number; z: number }, size: number) =>
      shadows.add(x, z, size, Math.max(0, y - heightAt(x, z)))
    addShadow(boy.root.position, 0.3)
    if (wolf.root.visible) addShadow(wolf.root.position, 0.5)
    if (bush.mesh.visible) shadows.add(WOLF_BUSH.x, WOLF_BUSH.z, 0.9)
    if (showVillagers) for (const { root } of villagers) addShadow(root.position, 0.4)

    const mood: SheepMood = {
      alert: !isSafe,
      fright: (i) => (t < T.gone ? 0.25 + Math.sin(now * 2 + i) * 0.15 : isSafe ? 0 : 0.6),
    }
    sheep.update(now, mood)
  }
  return { group, update }
}
