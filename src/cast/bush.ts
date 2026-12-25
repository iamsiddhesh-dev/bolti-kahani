import { Mesh } from 'three'
import { Builder } from '../world/builder'
import { onGround } from '../world/ground'
import { materials } from '../world/material'
import { bush } from '../world/props/plants'

/** A bush that can shake, because something hides in it. */
export function makeBush(x: number, z: number, size: number) {
  const leaf = new Builder()
  bush({ solid: leaf, leaf }, 'pinkCloth')
  const mesh = new Mesh(leaf.build(), materials.leaf)
  mesh.position.copy(onGround(x, z))
  mesh.receiveShadow = true

  /** `amount` is 0 for still and 1 for a good shake. */
  const shake = (now: number, amount: number) => {
    mesh.rotation.set(Math.sin(now * 27) * 0.07 * amount, 0, Math.sin(now * 34) * 0.12 * amount)
    mesh.scale.set(size, size * (1 + Math.abs(Math.sin(now * 21)) * 0.14 * amount), size)
  }
  shake(0, 0)
  return { mesh, shake }
}
