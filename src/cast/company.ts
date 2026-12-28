import { Group } from 'three'
import { makePondside, type Pondside } from '../pond/pondside'
import { WOLF_BUSH } from '../world/places'
import { makeBush } from './bush'
import { Dust } from './dust'
import { Face } from './face'
import { BOY, VILLAGERS, WOLF } from './people'
import { Rig } from './rig'
import { Shadows } from './shadows'
import { FLOCK, makeSheep, type Sheep } from './sheep'

/** Everyone in the story. They are made once, and each scene moves the ones it needs. */
export function gatherCompany() {
  const boy = new Rig(BOY)
  const villagers = VILLAGERS.map((person) => new Rig(person))
  const wolf = new Rig(WOLF)
  const sheep = makeSheep()
  const dust = new Dust()
  const shadows = new Shadows(villagers.length + 3 + FLOCK.length)
  const bush = makeBush(WOLF_BUSH.x, WOLF_BUSH.z, 1.3)

  let flock: Sheep[] = []
  /** Safe to call every frame. The sheep stand still, so their shadows are laid once and kept. */
  function placeSheep(places: Sheep[]) {
    if (flock === places) return
    walkSheep(places)
    shadows.keep()
  }
  /** For sheep on the move. It lays their shadows again every frame, so call it before any other shadow. */
  function walkSheep(places: Sheep[]) {
    flock = places
    sheep.moveTo(places)
    shadows.clearAll()
    for (const { x, z } of places) shadows.add(x, z, 0.5)
  }
  placeSheep(FLOCK)

  const group = new Group()
  group.add(boy.root, ...villagers.map((villager) => villager.root), wolf.root)
  group.add(sheep.group, shadows.mesh, dust.mesh, bush.mesh)
  const face = new Face(boy)
  const faces = villagers.map((villager) => new Face(villager))

  let pond: Pondside | undefined
  /** The woodcutter, the fairy and their water. They are made when they are first needed. */
  function atPond() {
    if (!pond) {
      pond = makePondside()
      group.add(pond.group)
    }
    return pond
  }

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
    pond?.close()
    dust.clear()
    bush.mesh.visible = false
    placeSheep(FLOCK)
  }
  return { group, boy, face, villagers, faces, wolf, sheep, dust, shadows, bush, placeSheep, walkSheep, atPond, reset }
}
export type Company = ReturnType<typeof gatherCompany>

/** A scene's actors. `now` is time since the page opened, for small moves like breathing. */
export type Actors = { group: Group; update: (now: number, dt: number) => void }
