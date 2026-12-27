import { Group } from 'three'
import { Shadows } from '../cast/shadows'
import { farLilies } from '../world/world'
import { makeAxe } from './axe'
import { LOGS, makeBank, STUMP } from './bank'
import { makeDrops } from './drops'
import { makeFairy } from './fairy'
import { shoreAt } from './shore'
import { makeWater } from './water'
import { makeWoodcutter } from './woodcutter'

/** Everything in the story at the pond. It is made once, and only seen in that story. */
export function makePondside() {
  const water = makeWater()
  const fairy = makeFairy()
  const woodcutter = makeWoodcutter()
  const axes = { gold: makeAxe('gold'), silver: makeAxe('silver'), old: makeAxe('old') }
  const drops = makeDrops()
  const shadows = new Shadows(4, shoreAt)
  shadows.add(STUMP.x, STUMP.z, 0.5)
  shadows.add(LOGS.x, LOGS.z, 0.85)
  shadows.keep()

  const group = new Group()
  group.add(makeBank(), water.mesh, drops.mesh, shadows.mesh, fairy.group, woodcutter.rig.root)
  group.add(...Object.values(axes).map((axe) => axe.group))
  group.visible = false

  return {
    group,
    water,
    fairy,
    woodcutter,
    axes,
    drops,
    shadows,
    /** Call it once in each frame of a scene here, before anything else. */
    open() {
      group.visible = true
      farLilies.visible = false
      fairy.group.visible = false
      for (const axe of Object.values(axes)) axe.group.visible = false
      shadows.clear()
      water.calm()
      drops.clear()
    },
    close() {
      group.visible = false
      farLilies.visible = true
    },
  }
}
export type Pondside = ReturnType<typeof makePondside>
