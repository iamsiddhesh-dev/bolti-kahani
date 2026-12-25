import { Group, Vector3 } from 'three'
import type { Actors, Company } from '../../cast/company'
import type { SheepMood } from '../../cast/sheep'
import { Sign } from '../../cast/sign'
import { clamp, lerp, smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { BOY_SPOT, WOLF_SPOT } from '../../world/places'
import { moveBoy } from './boy'
import { clock } from '../clock'
import { T } from './timeline'
import { makeVillagers } from './villagers'

/** The sheep jump when he shouts, and again when everyone arrives. */
function sheepMood(t: number): SheepMood {
  const scare = (start: number, late: number) =>
    smooth(start, start + 0.15, t - late) * (1 - smooth(start + 0.65, start + 1.05, t - late))
  return { alert: t > T.speak, fright: (i) => scare(T.heard, i * 0.03) + scare(T.arrive, i * 0.09) }
}

/** The two words fly from the boy to the village, growing as they go. */
function makeFlyingWords() {
  const words = [new Sign('Wolf!', '#ff9d1c', 150), new Sign('Wolf!', '#ff6a1c', 150)]
  const from = new Vector3(BOY_SPOT.x, BOY_SPOT.y + 1.25, BOY_SPOT.z - 0.3)
  const position = new Vector3()

  const update = (t: number) =>
    words.forEach((word, i) => {
      const k = (t - T.heard - i * 0.34) / 1.9
      if (k <= 0 || t > T.run - 0.7) return word.hide()
      const flown = clamp(k)
      const apart = Math.min(1, flown * 9)
      position.set(-2.5 + i * 2.4, 4.6 + i * 1.3, -41).sub(from).multiplyScalar(flown * flown).add(from)
      position.x += (i ? -0.6 : 0.55) * apart
      position.y += Math.sin(flown * Math.PI) * 2.4 + apart * (0.12 + i * 0.35)
      word.show(position, lerp(0.42, 2.5, flown) * Math.min(1, k * 14), 1 - smooth(0.85, 1.05, k))
    })
  return { sprites: words.map((word) => word.sprite), update }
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
  const words = makeFlyingWords()
  const group = new Group()
  group.add(crowd.group, ...words.sprites)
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
    sheep.update(now, sheepMood(t))
  }
  return { group, update }
}
