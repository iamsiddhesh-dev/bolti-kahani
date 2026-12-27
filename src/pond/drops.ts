import { DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import { seededRandom } from '../math'
import { WATER } from './shore'

const PER_SPLASH = 34
const SPLASHES = 2
const GRAVITY = 7.5

/** Drops that jump out of the water and fall back. Where they are only depends on the time since the splash. */
export function makeDrops() {
  const { between } = seededRandom(52)
  const drops = Array.from({ length: PER_SPLASH * SPLASHES }, () => ({
    angle: between(0, Math.PI * 2),
    out: between(0.25, 1.25),
    up: between(1.5, 3.6),
    size: between(0.012, 0.032),
    from: between(0.02, 0.2),
  }))
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshBasicMaterial({ color: '#d8fbf2' }), drops.length)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  const matrix = new Matrix4()
  const at = new Vector3()
  const size = new Vector3()
  const straight = new Quaternion()

  /** One of two splashes. `age` is the seconds since it began. */
  function splash(which: number, x: number, z: number, age: number, power = 1) {
    for (let i = 0; i < PER_SPLASH; i++) {
      const index = which * PER_SPLASH + i
      const { angle, out, up, size: drop, from } = drops[index]
      const far = from + out * age * power
      const high = up * Math.sqrt(power) * age - (GRAVITY * age * age) / 2
      const isThere = age > 0 && high > -0.03
      at.set(x + Math.cos(angle) * far, WATER + high, z + Math.sin(angle) * far)
      size.set(drop, drop * 1.5, drop).multiplyScalar(isThere ? 1 : 0)
      mesh.setMatrixAt(index, matrix.compose(at, straight, size))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  /** No drops in the air. */
  function clear() {
    for (let which = 0; which < SPLASHES; which++) splash(which, 0, 0, 0)
  }
  return { mesh, splash, clear }
}
