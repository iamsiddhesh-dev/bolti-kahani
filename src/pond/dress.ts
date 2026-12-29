import { Box3, DoubleSide, MeshLambertMaterial } from 'three'
import { pointsOf } from '../cast/face'
import type { Rig } from '../cast/rig'
import { withAir } from '../world/material'

/** For things people wear. Their own material, so three.js doesn't rebuild shader settings. */
export const cloth = withAir(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), { rim: true })

/** The size of the top of someone's hair, so a crown or a cloth sits right. Long hair and moustaches don't count. */
export function measureHair(rig: Rig) {
  const points = pointsOf(rig, 'hair')
  const { min, max } = new Box3().setFromPoints(points)
  const from = max.y - (max.x - min.x) * 0.55
  return new Box3().setFromPoints(points.filter(({ y }) => y > from))
}
