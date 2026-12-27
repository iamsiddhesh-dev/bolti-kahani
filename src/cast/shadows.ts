import { InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three'
import { light } from '../look'
import { heightAt as hillHeightAt } from '../world/ground'
import { softDot } from '../world/softDot'

const [sunX, sunY, sunZ] = light.sun.direction
const awayFromSun = new Vector3(-sunX, 0, -sunZ).normalize()
const LENGTH = 1 + 0.75 / Math.max(0.35, sunY)

const FACING = new Vector3(0, 0, 1)
const X_AXIS = new Vector3(1, 0, 0)

/** Soft shadows under feet, all in one draw call. They stretch away from the sun. */
export class Shadows {
  mesh: InstancedMesh
  private count = 0
  private fixed = 0

  /** `heightAt` tells how high the ground is. */
  constructor(
    max: number,
    private heightAt = hillHeightAt,
  ) {
    const material = new MeshBasicMaterial({
      color: light.shadow,
      map: softDot(),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    })
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1), material, max)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 2
  }

  /** `lift` is how far the feet are off the ground. */
  add(x: number, z: number, radius: number, lift = 0) {
    const { heightAt } = this
    const gap = 0.3
    const slope = new Vector3(
      heightAt(x - gap, z) - heightAt(x + gap, z),
      2 * gap,
      heightAt(x, z - gap) - heightAt(x, z + gap),
    ).normalize()

    // Lay it on the slope, then turn its long side away from the sun.
    const turn = new Quaternion().setFromUnitVectors(FACING, slope)
    const long = X_AXIS.clone().applyQuaternion(turn)
    const wanted = awayFromSun.clone().addScaledVector(slope, -awayFromSun.dot(slope)).normalize()
    const angle = Math.atan2(slope.dot(long.clone().cross(wanted)), long.dot(wanted))
    turn.premultiply(new Quaternion().setFromAxisAngle(slope, angle))

    const shift = radius * (LENGTH - 1) * 0.55
    const position = new Vector3(x + awayFromSun.x * shift, 0, z + awayFromSun.z * shift)
    position.y = heightAt(position.x, position.z) + 0.035
    const size = Math.max(0, 1 - lift * 1.1)
    const scale = new Vector3(radius * 2 * LENGTH * size, radius * 1.7 * size, 1)
    this.mesh.setMatrixAt(this.count++, new Matrix4().compose(position, turn, scale))
    this.mesh.count = this.count
    this.mesh.instanceMatrix.needsUpdate = true
  }

  /** Everything added so far stays for good. */
  keep() {
    this.fixed = this.count
  }

  clear() {
    this.count = this.fixed
  }

  clearAll() {
    this.count = this.fixed = 0
  }
}
