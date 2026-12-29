import { BufferAttribute, BufferGeometry, Line3, Matrix4, Vector3, type SkinnedMesh } from 'three'
import { smooth } from '../math'
import { SLOTS } from './people'

const SKIN = SLOTS.indexOf('skin')
const ARM_BONES = ['L', 'R'].flatMap((side) => ['UpperArm' + side, 'LowerArm' + side, 'Wrist' + side])
/** How much thinner the arm is where the sleeve covers it. */
const IN_SLEEVE = 0.3

/** Finds the triangles that are the bare skin of the arms and hands. */
function bareArms({ geometry, skeleton }: SkinnedMesh) {
  const bones = geometry.getAttribute('skinIndex')
  const weights = geometry.getAttribute('skinWeight')
  const slots = geometry.getAttribute('_slot')
  const isArm = skeleton.bones.map(({ name }) => ARM_BONES.includes(name))
  const inArm = Array.from({ length: slots.count }, (_, vertex) => {
    if (slots.getX(vertex) !== SKIN) return false
    let weight = 0
    for (let k = 0; k < 4; k++) if (isArm[bones.getComponent(vertex, k)]) weight += weights.getComponent(vertex, k)
    return weight > 0.5
  })
  const index = Array.from(geometry.getIndex()!.array)
  const arms: number[] = []
  const others: number[] = []
  for (let i = 0; i < index.length; i += 3) {
    const triangle = index.slice(i, i + 3)
    ;(triangle.every((vertex) => inArm[vertex]) ? arms : others).push(...triangle)
  }
  return { arms, others }
}

/**
 * The old man's model has no elbows: his forearms begin under the sleeves and come apart from them when he bends an arm.
 * He gets the arms of another man, which go on up into the sleeves. Both have bones of the same length.
 */
export function giveArms(to: SkinnedMesh, from: SkinnedMesh) {
  const { others } = bareArms(to)
  const { arms } = bareArms(from)
  const [old, other] = [to.geometry, from.geometry]
  const added = [...new Set(arms)]
  const placeOf = new Map(added.map((vertex, i) => [vertex, old.getAttribute('position').count + i]))
  const boneOf = from.skeleton.bones.map(({ name }) => to.skeleton.bones.findIndex((bone) => bone.name === name))

  const join = (name: string, size: number, read: (vertex: number) => number[]) => {
    const mine = old.getAttribute(name)
    const all = new Float32Array((mine.count + added.length) * size)
    for (let i = 0; i < mine.count; i++) for (let k = 0; k < size; k++) all[i * size + k] = mine.getComponent(i, k)
    added.forEach((vertex, i) => all.set(read(vertex), (mine.count + i) * size))
    return all
  }
  const four = (name: string, vertex: number) => [0, 1, 2, 3].map((k) => other.getAttribute(name).getComponent(vertex, k))

  // The two of them don't stand in the same place in the file. A bone tells how far they are apart.
  const theirs = from.skeleton.bones.findIndex(({ name }) => name === 'Chest')
  const toMesh = to.bindMatrix.clone().invert()
  const move = new Matrix4()
    .copy(toMesh)
    .multiply(to.skeleton.boneInverses[boneOf[theirs]].clone().invert())
    .multiply(from.skeleton.boneInverses[theirs])
    .multiply(from.bindMatrix)

  // The top of the new arm is made thinner, so it stays inside the sleeve.
  const bonePlace = (name: string) => {
    const bone = to.skeleton.bones.findIndex((each) => each.name === name)
    return new Vector3().setFromMatrixPosition(to.skeleton.boneInverses[bone].clone().invert()).applyMatrix4(toMesh)
  }
  const uppers = ['L', 'R'].map((side) => new Line3(bonePlace('UpperArm' + side), bonePlace('LowerArm' + side)))
  const nearest = new Vector3()
  const tuck = (at: Vector3) => {
    const upper = uppers.reduce((best, line) => (line.start.distanceTo(at) < best.start.distanceTo(at) ? line : best))
    const along = upper.closestPointToPointParameter(at, false)
    if (along > 0 && along < 1) at.lerp(upper.at(along, nearest), IN_SLEEVE * (1 - smooth(0.75, 0.95, along)))
    return at
  }

  const geometry = new BufferGeometry()
  const at = new Vector3()
  geometry.setAttribute('position', new BufferAttribute(join('position', 3, (vertex) =>
    tuck(at.fromBufferAttribute(other.getAttribute('position'), vertex).applyMatrix4(move)).toArray()), 3))
  geometry.setAttribute('skinIndex', new BufferAttribute(
    Uint16Array.from(join('skinIndex', 4, (vertex) => four('skinIndex', vertex).map((bone) => boneOf[bone]))), 4))
  geometry.setAttribute('skinWeight', new BufferAttribute(join('skinWeight', 4, (vertex) => four('skinWeight', vertex)), 4))
  geometry.setAttribute('_slot', new BufferAttribute(join('_slot', 1, () => [SKIN]), 1))
  geometry.setIndex([...others, ...arms.map((vertex) => placeOf.get(vertex)!)])
  to.geometry = geometry
}
