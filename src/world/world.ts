import { Group, Mesh, type Camera } from 'three'
import { Builder } from './builder'
import { makeFlowers, makeGrass } from './grass'
import { farHills, fields, pond, terrain } from './land'
import { materials, updateAir } from './material'
import { makeBirds, makeClouds, makeSkyDome, makeSmoke } from './sky'
import { village } from './village'

/** The hill, the village and the sky. Nearly everything is merged into three meshes. */
export function buildWorld() {
  const land = new Builder()
  const solid = new Builder()
  const leaf = new Builder()
  terrain(land)
  farHills(land)
  fields(land)
  pond(land, solid)
  village(solid, leaf)

  const landMesh = new Mesh(land.build(), materials.solid)
  const solidMesh = new Mesh(solid.build(), materials.solid)
  const leafMesh = new Mesh(leaf.build(), materials.leaf)
  for (const mesh of [landMesh, solidMesh, leafMesh]) {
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
  const group = new Group()
  group.add(landMesh, solidMesh, leafMesh, clouds.mesh, grass, flowers, makeSkyDome(), smoke.mesh, birds.mesh)

  return {
    group,
    grass,
    update(time: number, camera: Camera) {
      updateAir(time, camera)
      clouds.update(time)
      smoke.update(time, camera)
      birds.update(time)
    },
  }
}
