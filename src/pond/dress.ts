import { Box3, DoubleSide, MeshLambertMaterial, Vector3 } from 'three'
import { SLOTS } from '../cast/people'
import type { Rig } from '../cast/rig'
import { withAir } from '../world/material'

/** For things people wear. Their own material, so three.js doesn't rebuild shader settings. */
export const cloth = withAir(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), { rim: true })

/** All points of one colour, in the head's own space. */
function pointsOf(slot: (typeof SLOTS)[number], { mesh, bones }: Rig) {
  const slots = mesh.geometry.getAttribute('_slot')
  const position = mesh.geometry.getAttribute('position')
  const toHead = mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bones.Head)]
  const points: Vector3[] = []
  for (let i = 0; i < slots.count; i++) {
    if (SLOTS[slots.getX(i)] === slot) points.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(toHead))
  }
  return points
}

/** The size of the top of someone's hair, so a crown or a cloth sits right. Long hair and moustaches don't count. */
export function measureHair(rig: Rig) {
  const points = pointsOf('hair', rig)
  const { min, max } = new Box3().setFromPoints(points)
  const from = max.y - (max.x - min.x) * 0.55
  return new Box3().setFromPoints(points.filter(({ y }) => y > from))
}

/** Where the mouth is of a man whose moustache covers it. */
export function underMoustache(rig: Rig) {
  const eyes = new Box3().setFromPoints(pointsOf('eye', rig))
  const wide = eyes.max.x - eyes.min.x
  const inFront = ({ x, y, z }: Vector3) => y < eyes.min.y && Math.abs(x) < wide * 0.7 && z > eyes.min.z - wide * 0.1
  const moustache = new Box3().setFromPoints(pointsOf('hair', rig).filter(inFront))
  const { min, max } = moustache
  const half = wide * 0.32
  const y = min.y + (max.y - min.y) * 0.08
  return new Box3(new Vector3(-half, y, min.z), new Vector3(half, y, max.z))
}
