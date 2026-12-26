import { CatmullRomCurve3, Vector3 } from 'three'
import { clamp, layeredNoise, lerp, smooth } from '../math'

export const VILLAGE = { x: -3, z: -47 }
export const POND = { x: 19, z: -40, radius: 6 }

/** The land before the path is cut into it: the boy's hill, a second hill for the wolf, a rim all round. */
function wildHeight(x: number, z: number) {
  const hill = 9 * (1 - smooth(5, 31, Math.hypot(x * 0.85, z)))
  const wolfHill = 5 * (1 - smooth(4, 22, Math.hypot(x + 24, z + 6)))
  const fromMiddle = Math.hypot(x, (z + 34) * 0.95)
  const rim = smooth(44, 88, fromMiddle) * (13 + 9 * layeredNoise(x * 0.03 + 9, z * 0.03))
  // No bumps on the hilltop or in the village.
  const bumpy = Math.min(
    smooth(6, 20, Math.hypot(x, z)),
    smooth(15, 28, Math.hypot(x - VILLAGE.x, z - VILLAGE.z)),
  )
  const bumps = (layeredNoise(x * 0.09, z * 0.09) - 0.4) * 2.2 * bumpy
  const pond = 1.1 * (1 - smooth(POND.radius * 0.55, POND.radius * 1.15, Math.hypot(x - POND.x, z - POND.z)))
  return Math.max(hill, wolfHill) + rim + bumps - pond
}

const PATH_POINTS = [
  [-3, -45], [1.5, -38], [8.5, -31], [10, -23.5], [4, -17], [-3.5, -12.5], [-3.2, -7], [0.2, -3.4],
]
const path = new CatmullRomCurve3(
  PATH_POINTS.map(([x, z]) => new Vector3(x, 0, z)),
  false,
  'catmullrom',
  0.5,
)

const pathSamples = path.getSpacedPoints(140).map(({ x, z }) => ({ x, z, height: wildHeight(x, z) }))
// Smooth the path a few times, so nobody bounces as they run.
for (let pass = 0; pass < 6; pass++) {
  for (let i = 1; i < pathSamples.length - 1; i++) {
    const [before, here, after] = [pathSamples[i - 1], pathSamples[i], pathSamples[i + 1]]
    here.height = (before.height + here.height * 2 + after.height) / 4
  }
}

const squareDistance = (sample: { x: number; z: number }, x: number, z: number) =>
  (sample.x - x) ** 2 + (sample.z - z) ** 2

function nearestSample(x: number, z: number) {
  let best = 0
  let nearest = Infinity
  pathSamples.forEach((sample, i) => {
    const distance = squareDistance(sample, x, z)
    if (distance < nearest) {
      nearest = distance
      best = i
    }
  })
  return best
}

export const distanceToPath = (x: number, z: number) => Math.sqrt(squareDistance(pathSamples[nearestSample(x, z)], x, z))

/** The nearest place on the path, also between two samples. Without that, runners climb it like stairs. */
function nearestOnPath(x: number, z: number) {
  const i = nearestSample(x, z)
  let nearest = Infinity
  let height = 0
  for (const start of [Math.max(0, i - 1), Math.min(i, pathSamples.length - 2)]) {
    const [from, to] = [pathSamples[start], pathSamples[start + 1]]
    const [alongX, alongZ] = [to.x - from.x, to.z - from.z]
    const k = clamp(((x - from.x) * alongX + (z - from.z) * alongZ) / (alongX ** 2 + alongZ ** 2))
    const distance = squareDistance({ x: lerp(from.x, to.x, k), z: lerp(from.z, to.z, k) }, x, z)
    if (distance < nearest) {
      nearest = distance
      height = lerp(from.height, to.height, k)
    }
  }
  return { distance: Math.sqrt(nearest), height }
}

export function heightAt(x: number, z: number) {
  const { distance, height } = nearestOnPath(x, z)
  if (distance > 4.5) return wildHeight(x, z)
  return lerp(height - 0.06, wildHeight(x, z), smooth(1.1, 4.5, distance))
}

export const onGround = (x: number, z: number) => new Vector3(x, heightAt(x, z), z)

/** A point on the path, 0 in the village to 1 on the hilltop, moved sideways by `side` metres. */
export function pointOnPath(progress: number, side: number, point: Vector3, direction: Vector3) {
  const k = clamp(progress)
  path.getPointAt(k, point)
  path.getTangentAt(k, direction)
  point.x += -direction.z * side
  point.z += direction.x * side
  point.y = heightAt(point.x, point.z)
}
