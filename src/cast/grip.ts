import { Bone, Float32BufferAttribute, Matrix4, Quaternion, Vector3, type SkinnedMesh } from 'three'
import { smooth } from '../math'
import { SLOTS } from './people'

/*
 * The models have no finger bones, so each closed hand is one more shape of the mesh.
 * All sizes here are parts of the hand's length. In the left wrist's own space the fingers point
 * along y, the palm looks along -z, and the thumb is on the +x side. The right one is its mirror picture.
 */
const KNUCKLES = 0.53
/** How wide a closed hand goes round what it holds: a cup, or something thin like a string or a stick. */
export const ROUND_CUP = 0.21
export const ROUND_THIN = 0.13
/** In radians. Fingers that go further round would come out through the palm. */
const FARTHEST_ROUND = 3.3
const THUMB_FROM = new Vector3(0.17, 0.25, -0.04)
const THUMB_TURN = 1.25

/** Each open finger from the little one to the first: where it starts and ends sideways, and where it is in a closed hand. */
const FINGERS = [
  { from: -0.22, to: -0.29, closed: -0.18 },
  { from: -0.11, to: -0.18, closed: -0.092 },
  { from: 0, to: -0.03, closed: -0.004 },
  { from: 0.09, to: 0.09, closed: 0.084 },
]
/** Closed fingers are a little thicker, so there are no gaps between them. */
const FINGER_WIDTH = 1.5

const WOOD = SLOTS.indexOf('wood')

/**
 * Adds one closed hand to a mesh. Gives the middle of what it holds, in the wrist's space.
 * A walking stick that is part of the model lies on an open palm. It is moved to there.
 */
export function addGrip(mesh: SkinnedMesh, side: 'L' | 'R', round = ROUND_CUP) {
  const { geometry, skeleton } = mesh
  const wrist = skeleton.bones.findIndex((bone) => bone.name === 'Wrist' + side)
  const mirror = side === 'L' ? 1 : -1
  const toWrist = skeleton.boneInverses[wrist].clone().multiply(mesh.bindMatrix)
  const fromWrist = new Matrix4().copy(toWrist).invert()
  const positions = geometry.getAttribute('position')
  const bones = geometry.getAttribute('skinIndex')
  const weights = geometry.getAttribute('skinWeight')
  const slots = geometry.getAttribute('_slot')

  const hand: { vertex: number; weight: number; at: Vector3 }[] = []
  const stick: typeof hand = []
  for (let vertex = 0; vertex < positions.count; vertex++) {
    let weight = 0
    for (let k = 0; k < 4; k++) if (bones.getComponent(vertex, k) === wrist) weight += weights.getComponent(vertex, k)
    if (weight > 0.5) {
      const part = slots.getX(vertex) === WOOD ? stick : hand
      part.push({ vertex, weight, at: new Vector3().fromBufferAttribute(positions, vertex).applyMatrix4(toWrist) })
    }
  }
  const around = stick.length ? ROUND_THIN : round
  const length = Math.max(...hand.map(({ at }) => at.y))
  const moves = new Float32Array(positions.count * 3)
  const start = new Vector3()
  for (const { vertex, weight, at } of hand) {
    at.divideScalar(length).x *= mirror
    close(at, around).multiplyScalar(length).x *= mirror
    at.applyMatrix4(fromWrist)
    at.sub(start.fromBufferAttribute(positions, vertex)).multiplyScalar(weight).toArray(moves, vertex * 3)
  }
  geometry.morphAttributes.position = [...(geometry.morphAttributes.position ?? []), new Float32BufferAttribute(moves, 3)]
  geometry.morphTargetsRelative = true
  mesh.updateMorphTargets()
  const held = new Vector3(0.1 * mirror, KNUCKLES - 0.04, -around).multiplyScalar(length)
  if (stick.length) {
    const ends = [...stick].sort((a, b) => a.at.x - b.at.x)
    const [low, high] = [ends[0].at, ends[ends.length - 1].at]
    const inPalm = low.clone().lerp(high, (held.x - low.x) / (high.x - low.x))
    const move = held.clone().sub(inPalm)
    for (const { vertex, at } of stick) {
      at.add(move).applyMatrix4(fromWrist)
      positions.setXYZ(vertex, at.x, at.y, at.z)
    }
  }
  return { held, hasStick: stick.length > 0 }
}

/**
 * Gives the walking stick a bone of its own, so it can stand on the ground while the hand moves.
 * The bone is in metres. It starts where the hand holds the stick, and y goes up along the stick.
 */
export function loosenStick(mesh: SkinnedMesh, held: Vector3, size: number) {
  const { geometry, skeleton } = mesh
  const wrist = skeleton.bones.findIndex((bone) => bone.name === 'WristR')
  const toWrist = skeleton.boneInverses[wrist].clone().multiply(mesh.bindMatrix)
  const positions = geometry.getAttribute('position')
  const slots = geometry.getAttribute('_slot')
  const stick: number[] = []
  const low = new Vector3(-Infinity)
  const high = new Vector3(Infinity)
  const at = new Vector3()
  for (let vertex = 0; vertex < positions.count; vertex++) {
    if (slots.getX(vertex) !== WOOD) continue
    stick.push(vertex)
    at.fromBufferAttribute(positions, vertex).applyMatrix4(toWrist)
    // The thumb is up when he leans on it, and in the right hand it is on the -x side.
    if (at.x > low.x) low.copy(at)
    if (at.x < high.x) high.copy(at)
  }

  const inHand = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), high.sub(low).normalize())
  const toStick = new Matrix4()
    .makeRotationFromQuaternion(inHand.clone().invert())
    .scale(new Vector3().setScalar(size))
    .multiply(new Matrix4().makeTranslation(held.clone().negate()))
  const bone = new Bone()
  bone.name = 'Stick'
  // All copies of a model share this list, so it must not be changed.
  skeleton.boneInverses = [...skeleton.boneInverses, toStick.multiply(skeleton.boneInverses[wrist])]
  skeleton.bones.push(bone)
  skeleton.init()
  const [bones, weights] = [geometry.getAttribute('skinIndex'), geometry.getAttribute('skinWeight')]
  for (const vertex of stick) {
    bones.setXYZW(vertex, skeleton.bones.length - 1, 0, 0, 0)
    weights.setXYZW(vertex, 1, 0, 0, 0)
  }
  return { bone, inHand, below: held.distanceTo(low) * size }
}
export type Stick = ReturnType<typeof loosenStick>

/** An open hand has its fingers apart. In a closed one they lie side by side. */
function besideOthers({ x, y }: Vector3) {
  const k = (y - KNUCKLES) / (1 - KNUCKLES)
  const middles = FINGERS.map(({ from, to }) => from + (to - from) * k)
  const nearest = middles.reduce((best, middle, i) => (Math.abs(x - middle) < Math.abs(x - middles[best]) ? i : best), 0)
  const closed = FINGERS[nearest].closed + (x - middles[nearest]) * FINGER_WIDTH
  return x + (closed - x) * smooth(0, 0.2, k)
}

/** Moves one point of an open hand to where it is when the hand is closed. */
function close(at: Vector3, round: number) {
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
    // Round something thin the end of the thumb bends too, or it would stand straight out beside it.
    const past = Math.max(0, -at.z - round * 1.6)
    at.z += past * 0.75
    at.y += past * 1.1
  } else if (at.y > KNUCKLES) {
    // The fingers go round a circle in front of the palm.
    const angle = ((at.y - KNUCKLES) / (1 - KNUCKLES)) * Math.min((1 - KNUCKLES) / round, FARTHEST_ROUND)
    const out = round + at.z
    at.set(besideOthers(at), KNUCKLES + out * Math.sin(angle), out * Math.cos(angle) - round)
  }
  return at
}
