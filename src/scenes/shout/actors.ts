import { Group, Vector3 } from 'three'
import type { Actors, Company } from '../../cast/company'
import type { SheepMood } from '../../cast/sheep'
import { Sign } from '../../cast/sign'
import { smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { WOLF_SPOT } from '../../world/places'
import { moveBoy } from './boy'
import { clock } from '../clock'
import { makeFlyingWords } from '../flyingWords'
import { T } from './timeline'
import { makeVillagers } from './villagers'

/** The sheep jump when he shouts, and again when everyone arrives. */
function sheepMood(t: number): SheepMood {
  const scare = (start: number, late: number) =>
    smooth(start, start + 0.15, t - late) * (1 - smooth(start + 0.65, start + 1.05, t - late))
  return { alert: t > T.speak, fright: (i) => scare(T.heard, i * 0.03) + scare(T.arrive, i * 0.09) }
}

/** The real wolf steps out of the wood, stops, and turns his head to us. */
function moveWolf({ wolf }: Company, t: number, dt: number) {
  const { root } = wolf
  const k = smooth(T.wolf + 0.5, T.wolf + 2.3, t)
  const x = WOLF_SPOT.x - 1.2 * (1 - k)
  const z = WOLF_SPOT.z - 1.7 * (1 - k)
  const slope = Math.atan2(heightAt(x - 0.15, z - 0.45) - heightAt(x + 0.15, z + 0.45), 0.95)
  root.position.set(x, heightAt(x, z) - 0.04, z)
  root.rotation.set(slope, 0.42, 0, 'YXZ')

  if (k > 0.02 && k < 0.97) wolf.play('Walk', { fade: 0.25, speed: 0.8 })
  else wolf.play(k < 0.5 ? 'Idle_2_HeadLow' : 'Idle', { fade: 0.5 })
  wolf.update(dt)
  wolf.turnHead(0.75 * smooth(T.wolf + 1.9, T.wolf + 2.7, t))
}

export function stageShout(company: Company): Actors {
  const { boy, villagers, wolf, sheep, dust, shadows } = company
  const crowd = makeVillagers(company)
  const words = makeFlyingWords(['Wolf!', '#ff9d1c'], ['Wolf!', '#ff6a1c'], { start: T.heard, gone: T.run - 0.7 })
  const idea = new Sign('!', '#ffc53d')
  const aboveHead = new Vector3()
  const group = new Group()
  group.add(crowd.group, idea.sprite, ...words.sprites)
  let lastTime = 0

  function update(now: number, dt: number) {
    const { t } = clock
    const wasCut = Math.abs(t - lastTime) > 0.3
    lastTime = t
    if (wasCut) dust.clear()

    // Only move the people this shot can see. It saves a lot on a slow phone.
    const showBoy = t < T.follow + 0.7 || (t > T.climb - 0.1 && t < T.wolf)
    const showVillagers = t > T.follow - 0.1 && t < T.laugh
    const showWolf = t > T.wolf - 0.1
    boy.root.visible = showBoy
    wolf.root.visible = showWolf
    for (const villager of villagers) villager.root.visible = showVillagers

    shadows.clear()
    const shadowUnder = ({ x, y, z }: Vector3, radius: number, sitting = 0) =>
      shadows.add(x, z, radius, y - heightAt(x, z) + sitting * 0.3)
    if (showBoy) {
      const { sitting } = moveBoy(company, t, now, dt)
      shadowUnder(boy.root.position, 0.3, sitting)
    }
    if (showVillagers) {
      crowd.update(t, now, dt, wasCut)
      for (const villager of villagers) shadowUnder(villager.root.position, 0.4)
    } else {
      crowd.hideSigns()
    }
    if (showWolf) {
      moveWolf(company, t, dt)
      shadowUnder(wolf.root.position, 0.5)
    }
    words.update(t)
    const pop = smooth(T.idea, T.idea + 0.15, t) * (1 - smooth(T.line - 0.9, T.line - 0.7, t))
    idea.show(aboveHead.copy(boy.root.position).setY(boy.root.position.y + 1.45), 0.28 * pop)
    sheep.update(now, sheepMood(t))
  }
  return { group, update }
}
