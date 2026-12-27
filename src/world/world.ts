import { Group, Mesh, type Camera } from 'three'
import { Builder } from './builder'
import { makeFlowers, makeGrass } from './grass'
import { farHills, fields, pond, terrain } from './land'
import { materials, updateAir } from './material'
import { makeBirds, makeClouds, makeSkyDome, makeSmoke } from './sky'
import { village } from './village'

/** The pond's flowers as seen from the hill. The story at the pond hides them and brings its own. */
export const farLilies = new Group()

/** The hill, the village and the sky. Nearly everything is merged into three meshes. */
export function buildWorld() {
  const land = new Builder()
  const solid = new Builder()
  const leaf = new Builder()
  const lilies = new Builder()
  terrain(land)
  farHills(land)
  fields(land)
  pond(land, lilies)
  village(solid, leaf)

  const landMesh = new Mesh(land.build(), materials.solid)
  const solidMesh = new Mesh(solid.build(), materials.solid)
  const leafMesh = new Mesh(leaf.build(), materials.leaf)
  farLilies.add(new Mesh(lilies.build(), materials.solid))
  for (const mesh of [landMesh, solidMesh, leafMesh, ...(farLilies.children as Mesh[])]) {
    mesh.receiveShadow = true
    mesh.castShadow = mesh !== landMesh
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
  }

  const clouds = makeClouds()
  const grass = makeGrass()
  const flowers = makeFlowers()
  const smoke = makeSmoke()
  const birds = makeBirds()
  const dome = makeSkyDome()
  const group = new Group()
  group.add(landMesh, solidMesh, leafMesh, farLilies, clouds.mesh, grass, flowers, dome, smoke.mesh, birds.mesh)

  return {
    group,
    grass,
    dome,
    /** For a camera that looks up. The birds would fly right through its picture. */
    liftBirds(isHigh: boolean) {
      birds.mesh.position.y = isHigh ? 16 : 0
    },
    update(time: number, camera: Camera) {
      updateAir(time, camera)
      clouds.update(time)
      smoke.update(time, camera)
      birds.update(time)
    },
  }
}
