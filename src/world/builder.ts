import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4,
  Quaternion, Vector3,
} from 'three'
import { colors, light, type Role } from '../look'
import { seededRandom } from '../math'

export type Point = [number, number, number]
export type Quad = [Point, Point, Point, Point]

type Placing = {
  at?: Point
  rot?: Point
  scale?: Point | number
  /** Brightness at the bottom and at the top. */
  shade?: [number, number]
  /** How much the brightness varies from one face to the next. */
  jitter?: number
  /** How far the wind moves it. */
  wind?: number
}
type CylinderOptions = Placing & { sides?: number }
type BlobOptions = Placing & { detail?: number; rough?: number }

const { next: random } = seededRandom(7)
const UNIT_BOX = new BoxGeometry(1, 1, 1)
const shadowColor = new Color(light.shadow)

const edge1 = new Vector3()
const edge2 = new Vector3()
function faceNormal(a: Vector3, b: Vector3, c: Vector3) {
  return edge1.subVectors(b, a).cross(edge2.subVectors(c, a))
}

function transform(at: Point, rot: Point, scale: Point | number) {
  const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale)
  return new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rot)), size)
}

/** Merges many small shapes into one mesh, so a whole village is one draw call. */
export class Builder {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private winds: number[] = []
  private places = [new Matrix4()]
  private palette = new Map<Role, Color>()

  /** Everything added until pop() is placed relative to this spot. */
  push(at: Point, turn = 0, scale = 1) {
    this.places.push(this.place.clone().multiply(transform(at, [0, turn, 0], scale)))
  }

  pop() {
    this.places.pop()
  }

  private get place() {
    return this.places.at(-1)!
  }

  add(shape: BufferGeometry, role: Role, options: Placing = {}) {
    const { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, shade = [0.86, 1.04], jitter = 0.05, wind = 0 } = options
    const position = (shape.index ? shape.toNonIndexed() : shape).getAttribute('position')
    const matrix = transform(at, rot, scale).premultiply(this.place)
    const points = Array.from({ length: position.count }, (_, i) =>
      new Vector3().fromBufferAttribute(position, i).applyMatrix4(matrix),
    )
    const heights = points.map((point) => point.y)
    const low = Math.min(...heights)
    const high = Math.max(...heights)

    for (let i = 0; i < points.length; i += 3) {
      const corners = [points[i], points[i + 1], points[i + 2]]
      const normal = faceNormal(corners[0], corners[1], corners[2])
      if (normal.lengthSq() < 1e-12) continue
      normal.normalize()
      const faceShade = 1 + (random() - 0.5) * 2 * jitter
      for (const point of corners) {
        const height = high > low ? (point.y - low) / (high - low) : 1
        this.vertex(point, normal, role, faceShade * (shade[0] + (shade[1] - shade[0]) * height), wind)
      }
    }
  }

  triangle(corners: [Point, Point, Point], role: Role, shades: number | [number, number, number] = 1, wind = 0) {
    const points = corners.map((corner) => new Vector3(...corner).applyMatrix4(this.place))
    const normal = faceNormal(points[0], points[1], points[2]).normalize()
    points.forEach((point, i) => {
      this.vertex(point, normal, role, typeof shades === 'number' ? shades : shades[i], wind)
    })
  }

  quad([a, b, c, d]: Quad, role: Role, shades: number | [number, number, number, number] = 1, wind = 0) {
    const [sa, sb, sc, sd] = typeof shades === 'number' ? [shades, shades, shades, shades] : shades
    this.triangle([a, b, c], role, [sa, sb, sc], wind)
    this.triangle([a, c, d], role, [sa, sc, sd], wind)
  }

  box(at: Point, size: Point, role: Role, options: Placing = {}) {
    this.add(UNIT_BOX, role, { at, scale: size, ...options })
  }

  cylinder(at: Point, bottom: number, top: number, height: number, role: Role, options: CylinderOptions = {}) {
    this.add(new CylinderGeometry(top, bottom, height, options.sides ?? 7, 1), role, { at, ...options })
  }

  /** A lumpy ball: leaves, bushes, rocks and clouds. */
  blob(at: Point, size: Point, role: Role, { detail = 1, rough = 0.14, ...options }: BlobOptions = {}) {
    const ball = new IcosahedronGeometry(1, detail)
    const position = ball.getAttribute('position')
    // Corners that touch must move together, or the ball would tear open.
    const lumps = new Map<string, number>()
    for (let i = 0; i < position.count; i++) {
      const corner = [position.getX(i), position.getY(i), position.getZ(i)]
      const key = corner.map((value) => value.toFixed(3)).join()
      if (!lumps.has(key)) lumps.set(key, 1 + (random() - 0.5) * 2 * rough)
      const lump = lumps.get(key)!
      position.setXYZ(i, corner[0] * lump, corner[1] * lump, corner[2] * lump)
    }
    this.add(ball, role, { at, scale: size, rot: [0, random() * 6, 0], shade: [0.74, 1.12], ...options })
  }

  build() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3))
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3))
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3))
    if (this.winds.some(Boolean)) {
      geometry.setAttribute('wind', new BufferAttribute(new Float32Array(this.winds), 1))
    }
    geometry.computeBoundingSphere()
    return geometry
  }

  private vertex(point: Vector3, normal: Vector3, role: Role, shade: number, wind: number) {
    const color = this.palette.get(role) ?? new Color(colors[role])
    this.palette.set(role, color)
    const cool = shade < 1 ? (1 - shade) * 0.35 : 0 // dark parts lean to the shadow colour
    this.positions.push(point.x, point.y, point.z)
    this.normals.push(normal.x, normal.y, normal.z)
    this.colors.push(
      (color.r * (1 - cool) + shadowColor.r * cool) * shade,
      (color.g * (1 - cool) + shadowColor.g * cool) * shade,
      (color.b * (1 - cool) + shadowColor.b * cool) * shade,
    )
    this.winds.push(wind)
  }
}
