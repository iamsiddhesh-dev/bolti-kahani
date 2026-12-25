import { Group } from 'three'
import { Dust } from './dust'
import { Face } from './face'
import { BOY, VILLAGERS, WOLF } from './people'
import { Rig } from './rig'
import { Shadows } from './shadows'
import { makeSheep } from './sheep'

/** Everyone in the story. They are made once, and each scene moves the ones it needs. */
export function gatherCompany() {
  const boy = new Rig(BOY)
  const villagers = VILLAGERS.map((person) => new Rig(person))
  const wolf = new Rig(WOLF)
  const sheep = makeSheep()
  const dust = new Dust()
  const shadows = new Shadows(villagers.length + 2 + sheep.spots.length)
  for (const { x, z } of sheep.spots) shadows.add(x, z, 0.5)
  shadows.keep()

  const group = new Group()
  group.add(boy.root, ...villagers.map((villager) => villager.root), wolf.root)
  group.add(sheep.group, shadows.mesh, dust.mesh)
  const face = new Face(boy)
  const faces = villagers.map((villager) => new Face(villager))

  /** Undoes what a scene may have left on people, so the next one starts clean. */
  function reset() {
    for (const { root } of [boy, wolf, ...villagers]) {
      root.rotation.set(0, 0, 0)
      root.scale.setScalar(1)
    }
    for (const each of [face, ...faces]) {
      each.openMouth(0)
      each.shutEyes(false)
    }
    dust.clear()
  }
  return { group, boy, face, villagers, faces, wolf, sheep, dust, shadows, reset }
}
export type Company = ReturnType<typeof gatherCompany>

/** A scene's actors. `now` is time since the page opened, for small moves like breathing. */
export type Actors = { group: Group; update: (now: number, dt: number) => void }
