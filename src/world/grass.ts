import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion,
  Vector3,
} from 'three'
import { colors, type Role } from '../look'
import { noise, seededRandom } from '../math'
import { heightAt, pointOnPath } from './ground'
import { grassRole, isBare } from './land'
import { withAir } from './material'
import { landRandom } from './random'

const { next: random, between } = landRandom
type Spot = [x: number, z: number]
type Triple = [number, number, number]

const plantMaterial = (clouds: boolean) =>
  withAir(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), {
    wind: true,
    faceUp: true,
    clouds,
  })

/** Small hand-made triangles. Every normal points up, so plants are lit like the ground. */
class PlantShape {
  private positions: number[] = []
  private colors: number[] = []
  private winds: number[] = []

  triangle(points: [Triple, Triple, Triple], tints: [Triple, Triple, Triple], winds: Triple) {
    this.positions.push(...points.flat())
    this.colors.push(...tints.flat())
    this.winds.push(...winds)
  }

  build() {
    const geometry = new BufferGeometry()
    const up = this.positions.map((_, i) => (i % 3 === 1 ? 1 : 0))
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3))
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(up), 3))
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3))
    geometry.setAttribute('wind', new BufferAttribute(new Float32Array(this.winds), 1))
    return geometry
  }
}

function grassPatch() {
  const shape = new PlantShape()
  const { next } = seededRandom(3)
  const root: Triple = [0.94, 0.94, 0.94]
  const tip: Triple = [1.32, 1.32, 1.2]
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * 6.28 + next()
    const out = 0.05 + next() * 0.16
    const height = 0.15 + next() * 0.17
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)]
    const [x, z] = [dx * out, dz * out]
    const half = 0.03
    shape.triangle(
      [
        [x - dz * half, 0, z + dx * half],
        [x + dz * half, 0, z - dx * half],
        [x + dx * 0.13, height, z + dz * 0.13],
      ],
      [root, root, tip],
      [0, 0, 1],
    )
  }
  return shape.build()
}

/** Flowers move much less than grass, and as one piece. */
const FLOWER_WIND = 0.22
const FLOWER_HEIGHT = 0.21

function flowerHead() {
  const shape = new PlantShape()
  const height = FLOWER_HEIGHT
  const middle: Triple = [0, height, 0]
  const add = (points: [Triple, Triple, Triple], tint: Triple) =>
    shape.triangle(points, [tint, tint, tint], [FLOWER_WIND, FLOWER_WIND, FLOWER_WIND])
  const around = (angle: number, out: number, up: number): Triple => [
    Math.cos(angle) * out,
    height + up,
    Math.sin(angle) * out,
  ]
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * 6.2832
    const tip = around(angle, 0.13, 0.03)
    add([around(angle - 0.36, 0.075, 0.012), middle, tip], [1, 1, 1])
    add([middle, around(angle + 0.36, 0.075, 0.012), tip], [0.88, 0.88, 0.88])
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * 6.2832
    add([around(angle + 1.5708, 0.035, 0.02), around(angle, 0.035, 0.02), [0, height + 0.05, 0]], [1.3, 0.75, 0.25])
  }
  return shape.build()
}

/** Two crossed blades, so it is seen from every side, and two leaves. The foot stays where it is. */
function flowerStem() {
  const shape = new PlantShape()
  const top: Triple = [0, FLOWER_HEIGHT, 0]
  const dark: Triple = [0.8, 0.8, 0.8]
  const light: Triple = [1.1, 1.1, 1.1]
  for (const [x, z] of [[0.02, 0], [0, 0.02]]) {
    shape.triangle([[x, -0.05, z], [-x, -0.05, -z], top], [dark, dark, light], [0, 0, FLOWER_WIND])
  }
  for (const side of [1, -1]) {
    shape.triangle(
      [[0, 0, 0.025], [0, 0, -0.025], [side * 0.11, 0.1, side * 0.03]], [dark, dark, light], [0, 0, FLOWER_WIND / 2],
    )
  }
  return shape.build()
}

function inDisc(x: number, z: number, radius: number): Spot {
  const angle = random() * 6.28
  const out = Math.sqrt(random()) * radius
  return [x + Math.cos(angle) * out, z + Math.sin(angle) * out]
}

type Scatter = {
  count: number
  shape: BufferGeometry
  material: MeshLambertMaterial
  pickSpot: () => Spot
  size: [number, number]
  lift: number
  color: (spot: Spot, i: number, tint: Color) => void
  avoid?: (x: number, z: number) => boolean
}

/** Many copies of one shape on open ground, all in one draw call. */
function scatter({ count, shape, material, pickSpot, size, lift, color, avoid }: Scatter) {
  const mesh = new InstancedMesh(shape, material, count)
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  const matrix = new Matrix4()
  const turn = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const tint = new Color()

  let placed = 0
  for (let tries = 0; placed < count && tries < count * 12; tries++) {
    const [x, z] = pickSpot()
    if (isBare(x, z) || avoid?.(x, z)) continue
    const width = between(...size)
    turn.setFromAxisAngle(up, random() * 6.28)
    const scale = new Vector3(width, width * between(0.8, 1.25), width)
    mesh.setMatrixAt(placed, matrix.compose(new Vector3(x, heightAt(x, z) + lift, z), turn, scale))
    color([x, z], placed, tint)
    mesh.setColorAt(placed, tint)
    placed++
  }
  mesh.count = placed
  return mesh
}

function grassSpot(): Spot {
  const where = random()
  if (where < 0.6) return inDisc(0, -2, 15)
  if (where >= 0.85) return inDisc(0, -20, 34)
  const point = new Vector3()
  const alongPath = random()
  const side = (random() < 0.5 ? -1 : 1) * between(1.6, 4.5)
  pointOnPath(alongPath, side, point, new Vector3())
  return [point.x, point.z]
}

export function makeGrass() {
  return scatter({
    count: 4200,
    shape: grassPatch(),
    material: plantMaterial(true),
    pickSpot: grassSpot,
    size: [0.75, 1.45],
    lift: -0.03,
    color: ([x, z], i, tint) => tint.set(colors[grassRole(x, z)]).multiplyScalar(0.92 + 0.22 * noise(i, 1)),
  })
}

/** Where the camera is near the ground, [x, z, metres to keep free]. A flower here would sweep over the screen. */
const CAMERA_SPOTS: [number, number, number][] = [
  [-2.2, 3.3, 2.8], [-1.4, 6.7, 2.8], [0, -1.7, 2.2], [2.2, -5.1, 2.4], [4.9, -4.2, 2.2], [-5.5, -4, 2.2], [-9, -6.3, 2.8],
]
const isByCamera = (x: number, z: number) => CAMERA_SPOTS.some(([cx, cz, free]) => Math.hypot(x - cx, z - cz) < free)

const FLOWER_COLORS: Role[] = ['marigold', 'whiteCloth', 'pinkCloth', 'mustard']

export function makeFlowers() {
  const material = plantMaterial(false)
  const heads = scatter({
    count: 420,
    shape: flowerHead(),
    material,
    pickSpot: () => (random() < 0.6 ? inDisc(0, -2, 13) : inDisc(0, -18, 30)),
    size: [0.8, 1.35],
    lift: -0.01,
    color: (_, i, tint) => tint.set(colors[FLOWER_COLORS[i % 4]]),
    avoid: isByCamera,
  })
  const stems = new InstancedMesh(flowerStem(), material, heads.count)
  stems.instanceMatrix = heads.instanceMatrix
  const green = new Color(colors.leaf)
  for (let i = 0; i < heads.count; i++) stems.setColorAt(i, green)
  stems.receiveShadow = true
  stems.frustumCulled = false
  return new Group().add(heads, stems)
}
