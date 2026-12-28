import { Float32BufferAttribute, Matrix4, Vector3, type SkinnedMesh } from 'three'
import { smooth } from '../math'

/*
 * The models have no finger bones, so each closed hand is one more shape of the mesh.
 * All sizes here are parts of the hand's length. In the left wrist's own space the fingers point
 * along y, the palm looks along -z, and the thumb is on the +x side. The right one is its mirror picture.
 */
const KNUCKLES = 0.53
const ROUND = 0.21
const THUMB_FROM = new Vector3(0.17, 0.25, -0.04)
const THUMB_TURN = 1.25

/** The middle of what the hand holds. */
const HELD = new Vector3(0.1, KNUCKLES - 0.04, -ROUND)

/** Adds one closed hand to a mesh. Gives the middle of what it holds, in the wrist's space. */
export function addGrip(mesh: SkinnedMesh, side: 'L' | 'R') {
  const { geometry, skeleton } = mesh
  const wrist = skeleton.bones.findIndex((bone) => bone.name === 'Wrist' + side)
  const mirror = side === 'L' ? 1 : -1
  const toWrist = skeleton.boneInverses[wrist].clone().multiply(mesh.bindMatrix)
  const fromWrist = new Matrix4().copy(toWrist).invert()
  const positions = geometry.getAttribute('position')
  const bones = geometry.getAttribute('skinIndex')
  const weights = geometry.getAttribute('skinWeight')

  const hand: { vertex: number; weight: number; at: Vector3 }[] = []
  for (let vertex = 0; vertex < positions.count; vertex++) {
    let weight = 0
    for (let k = 0; k < 4; k++) if (bones.getComponent(vertex, k) === wrist) weight += weights.getComponent(vertex, k)
    if (weight > 0.5) {
      hand.push({ vertex, weight, at: new Vector3().fromBufferAttribute(positions, vertex).applyMatrix4(toWrist) })
    }
  }
  const length = Math.max(...hand.map(({ at }) => at.y))
  const moves = new Float32Array(positions.count * 3)
  const start = new Vector3()
  for (const { vertex, weight, at } of hand) {
    at.divideScalar(length).x *= mirror
    close(at).multiplyScalar(length).x *= mirror
    at.applyMatrix4(fromWrist)
    at.sub(start.fromBufferAttribute(positions, vertex)).multiplyScalar(weight).toArray(moves, vertex * 3)
  }
  geometry.morphAttributes.position = [...(geometry.morphAttributes.position ?? []), new Float32BufferAttribute(moves, 3)]
  geometry.morphTargetsRelative = true
  mesh.updateMorphTargets()
  const held = HELD.clone().multiplyScalar(length)
  held.x *= mirror
  return held
}

/** Moves one point of an open hand to where it is when the hand is closed. */
function close(at: Vector3) {
  const isThumb = at.x > 0.14 && at.y > 0.2 && at.y < 0.55
  if (isThumb) {
    const amount = smooth(0.14, 0.24, at.x)
    const { x, y, z } = at.clone().sub(THUMB_FROM)
    const angle = THUMB_TURN * amount
    at.set(
      THUMB_FROM.x + x * (1 - 0.6 * amount),
      THUMB_FROM.y + y * Math.cos(angle) + z * Math.sin(angle),
      THUMB_FROM.z - y * Math.sin(angle) + z * Math.cos(angle),
    )
  } else if (at.y > KNUCKLES) {
    // The fingers go round a circle in front of the palm.
    const angle = (at.y - KNUCKLES) / ROUND
    const out = ROUND + at.z
    at.set(at.x, KNUCKLES + out * Math.sin(angle), out * Math.cos(angle) - ROUND)
  }
  return at
}
