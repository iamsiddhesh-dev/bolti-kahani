import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Vector3, type Camera } from 'three'
import { colors } from '../look'
import { seededRandom } from '../math'
import { softDot } from '../world/softDot'

const { between } = seededRandom(77)
const MAX = 90

type Puff = { position: Vector3; speed: Vector3; age: number; life: number; size: number }

/** Dust from running feet. Old puffs are used again. */
export class Dust {
  mesh: InstancedMesh
  private puffs: Puff[]
  private next = 0

  constructor() {
    const material = new MeshBasicMaterial({
      color: new Color(colors.dirt).lerp(new Color('#fff3df'), 0.55),
      map: softDot(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1), material, MAX)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 3
    this.puffs = Array.from({ length: MAX }, () => ({
      position: new Vector3(),
      speed: new Vector3(),
      age: Infinity,
      life: 1,
      size: 0,
    }))
  }

  add({ x, y, z }: Vector3, size: number) {
    const puff = this.puffs[this.next++ % MAX]
    puff.position.set(x + between(-0.125, 0.125), y + 0.06, z + between(-0.125, 0.125))
    puff.speed.set(between(-0.45, 0.45), between(0.5, 1.2), between(-0.45, 0.45))
    puff.age = 0
    puff.life = between(0.55, 1.05)
    puff.size = between(0.3, 0.65) * size
  }

  clear() {
    for (const puff of this.puffs) puff.age = Infinity
  }

  update(dt: number, camera: Camera) {
    const matrix = new Matrix4()
    const scale = new Vector3()
    this.puffs.forEach((puff, i) => {
      puff.age += dt
      const k = puff.age / puff.life
      if (k < 1) {
        puff.position.addScaledVector(puff.speed, dt)
        puff.speed.multiplyScalar(1 - dt * 2.4)
      }
      scale.setScalar(k < 1 ? puff.size * (0.5 + k * 1.7) * Math.min(1, (1 - k) * 2.2) : 0)
      this.mesh.setMatrixAt(i, matrix.compose(puff.position, camera.quaternion, scale))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
