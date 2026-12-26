import { InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { smooth } from '../math'
import { Builder } from '../world/builder'
import { materials } from '../world/material'
import type { Rig } from './rig'

/** A small clay cup of tea. */
function cupShape() {
  const b = new Builder()
  b.cylinder([0, 0, 0], 0.034, 0.048, 0.09, 'geru', { sides: 8 })
  return b.build()
}

const ELBOW = new Vector3(0.9, 0.75, -0.1)
const UP = new Vector3(0, 1, 0)
const UPRIGHT = new Quaternion()
const wrist = new Vector3()
const fingers = new Vector3()
const size = new Vector3()
const matrix = new Matrix4()

/** Now and then someone takes a sip, not all at once. 0 to 1. */
export const sipping = (now: number, i: number) => smooth(0.55, 0.85, Math.sin(now * 0.9 + i * 1.9))

/** A cup for everyone's left hand. It stands on the open palm. */
export function makeCups(count: number) {
  const mesh = new InstancedMesh(cupShape(), materials.flock, count)
  mesh.frustumCulled = false

  /** `lift` 1 is a sip. `held` 0 puts the cup away and lets the arm go. */
  function hold(villager: Rig, i: number, lift: number, held = 1) {
    const height = villager.person.height ?? 1
    wrist.set(0.2 - lift * 0.05, (1.12 + lift * 0.34) * height, 0.24 - lift * 0.02)
    fingers.set(-0.35 - lift * 0.5, 0, 0.9 - lift * 0.45).normalize()
    villager.reach('ArmL', wrist, ELBOW, held)
    villager.turnHand('ArmL', fingers, UP, held)
    villager.turnHead(0, -0.12 * lift)
    villager.root.updateWorldMatrix(true, true)
    villager.bones.WristL.getWorldPosition(wrist)
    fingers.transformDirection(villager.root.matrixWorld)
    wrist.addScaledVector(fingers, 0.15 * height).y += 0.02
    mesh.setMatrixAt(i, matrix.compose(wrist, UPRIGHT, size.setScalar(held > 0.5 ? 1 : 0)))
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, hold }
}
