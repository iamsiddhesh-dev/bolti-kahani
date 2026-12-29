import { InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { smooth } from '../math'
import { Builder } from '../world/builder'
import { materials } from '../world/material'
import type { Rig } from './rig'

/** A clay cup of tea, a little taller than a hand is wide, so it shows above the fingers. */
function cupShape() {
  const b = new Builder()
  b.cylinder([0, -0.075, 0], 0.036, 0.05, 0.135, 'geru', { sides: 8 })
  return b.build()
}

const ELBOW = new Vector3(0.9, 0.75, -0.1)
const NO_TURN = new Quaternion()
const Y_AXIS = new Vector3(0, 1, 0)
const X_AXIS = new Vector3(1, 0, 0)
const wrist = new Vector3()
const fingers = new Vector3()
const palm = new Vector3()
const up = new Vector3()
const place = new Vector3()
const turn = new Quaternion()
const toUpright = new Quaternion().setFromUnitVectors(Y_AXIS, X_AXIS)
const size = new Vector3()
const matrix = new Matrix4()

/** Now and then someone takes a sip, not all at once. 0 to 1. */
export const sipping = (now: number, i: number) => smooth(0.55, 0.85, Math.sin(now * 0.9 + i * 1.9))

/** A cup for everyone's left hand. The fingers close round it, and it moves with the hand. */
export function makeCups(count: number) {
  const mesh = new InstancedMesh(cupShape(), materials.flock, count)
  mesh.frustumCulled = false

  /** `lift` 1 is a sip. `held` 0 puts the cup away and lets the arm go. */
  function hold(villager: Rig, i: number, lift: number, held = 1) {
    const height = villager.person.height ?? 1
    wrist.set(0.21 - lift * 0.05, (1.19 + lift * 0.44) * height, 0.24 + lift * 0.075)
    // A sip tips the top of the cup towards the mouth.
    const tip = lift * 0.75
    up.set(0, Math.cos(tip), -Math.sin(tip))
    fingers.set(-0.4 - lift * 0.45, 0, 0.9 - lift * 0.4)
    fingers.addScaledVector(up, -fingers.dot(up)).normalize()
    palm.crossVectors(fingers, up)
    villager.reach('ArmL', wrist, ELBOW, held)
    villager.turnHand('ArmL', fingers, palm, held)
    villager.grip(held)
    villager.turnHead(0, -0.12 * lift)

    villager.root.updateWorldMatrix(true, true)
    villager.bones.WristL.localToWorld(place.copy(villager.inGrip))
    villager.bones.WristL.getWorldQuaternion(turn).multiply(toUpright)
    mesh.setMatrixAt(i, matrix.compose(place, held > 0 ? turn : NO_TURN, size.setScalar(held > 0.5 ? height : 0)))
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, hold }
}
