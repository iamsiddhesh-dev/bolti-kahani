import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import type { Role } from '../../look'
import { lerp } from '../../math'
import type { Builder, Point } from '../builder'
import { propRandom } from '../random'

const { next: random, between } = propRandom
const FULL_TURN = 6.28

/** Leaves go in their own mesh, because the wind moves them. */
export type PlantBuilders = { solid: Builder; leaf: Builder }

export function neem({ solid, leaf }: PlantBuilders, role: Role = 'leaf', detail = 1) {
  const lean = between(-0.15, 0.15)
  solid.cylinder([lean * 0.8, 1.1, 0], 0.26, 0.15, 2.4, 'trunk', { rot: [0, 0, -lean], sides: 6 })
  for (let i = 0; i < 6; i++) {
    const isTop = i === 0
    const angle = (i / 6) * FULL_TURN + between(-0.3, 0.3)
    const out = isTop ? 0 : between(0.8, 1.15)
    const y = isTop ? 3.9 : between(2.5, 3.3)
    const at: Point = [Math.cos(angle) * out + lean, y, Math.sin(angle) * out]
    const size: Point = [between(0.95, 1.3), between(0.75, 0.95), between(0.95, 1.3)]
    leaf.blob(at, size, i % 3 === 1 ? 'leafWarm' : role, { wind: 0.7, rough: 0.2, detail })
  }
}

export function palm({ solid, leaf }: PlantBuilders) {
  const lean = between(-1.2, 1.2)
  const top = new Vector3(lean, 6.2, between(-0.6, 0.6))
  const trunk = new CatmullRomCurve3([new Vector3(0, -0.2, 0), new Vector3(lean * 0.25, 2.6, 0), top])
  solid.add(new TubeGeometry(trunk, 6, 0.17, 5), 'bark', { shade: [0.75, 1.1], jitter: 0.12 })

  for (let i = 0; i < 9; i++) palmLeaf(leaf, top, (i / 9) * FULL_TURN + between(-0.15, 0.15))

  for (let i = 0; i < 4; i++) {
    const at: Point = [top.x + Math.cos(i * 1.6) * 0.24, top.y - 0.22, top.z + Math.sin(i * 1.6) * 0.24]
    solid.blob(at, [0.17, 0.2, 0.17], 'trunk', { detail: 0 })
  }
}

function palmLeaf(leaf: Builder, top: Vector3, angle: number) {
  const length = between(2.1, 2.7)
  const arch = between(0.35, 0.75)
  const dx = Math.cos(angle)
  const dz = Math.sin(angle)
  const spine = (k: number): Point => [
    top.x + dx * length * k,
    top.y + arch * Math.sin(k * 2.4) - k * k * 1.7,
    top.z + dz * length * k,
  ]
  const widthAt = (k: number) => 0.42 * Math.sin(Math.min(1, k * 1.15 + 0.12) * 3) + 0.02
  const edge = (k: number, side: number): Point => {
    const [x, y, z] = spine(k)
    const width = widthAt(k)
    return [x - dz * width * side, y - width * 0.75, z + dx * width * side]
  }

  const parts = 5
  for (let part = 0; part < parts; part++) {
    const from = part / parts
    const to = (part + 1) / parts
    for (const side of [1, -1]) {
      const shade = side > 0 ? 1.08 : 0.86
      const wind = 0.5 + to
      const [a, b, c, d] = [spine(from), spine(to), edge(to, side), edge(from, side)]
      leaf.quad([a, b, c, d], 'palm', shade, wind)
      leaf.quad([d, c, b, a], 'palm', shade * 0.75, wind)
    }
  }
}

type BanyanOptions = { seat?: boolean; looseLeaves: number }

/** The big shade tree: a wide crown, hanging roots, and a stone seat round it in the village. */
export function banyan({ solid, leaf }: PlantBuilders, { seat = false, looseLeaves }: BanyanOptions) {
  if (seat) {
    solid.cylinder([0, 0.3, 0], 2.5, 2.4, 0.7, 'stone', { sides: 12, jitter: 0.08 })
    solid.cylinder([0, 0.68, 0], 2.52, 2.52, 0.12, 'geru', { sides: 12 })
  }
  const base = seat ? 0.6 : -0.2
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * FULL_TURN
    solid.cylinder([Math.cos(angle) * 0.36, base + 1.5, Math.sin(angle) * 0.36], 0.4, 0.26, 3.2, 'trunk', {
      sides: 6,
      rot: [Math.sin(angle) * -0.09, 0, Math.cos(angle) * 0.09],
      shade: [0.62, 1.05],
    })
  }
  for (let i = 0; i < 6; i++) branchWithRoots(solid, base, (i / 6) * FULL_TURN + 0.4)

  for (let i = 0; i < 17; i++) {
    const ring = i < 9 ? 1 : i < 15 ? 0.55 : 0.1
    const height = i < 9 ? between(3.9, 4.4) : i < 15 ? between(5, 5.5) : 6
    const angle = i * 2.4
    const size: Point = [between(1.3, 1.75), between(0.8, 1.05), between(1.3, 1.75)]
    const role: Role = i % 5 === 0 ? 'leafWarm' : i % 3 === 0 ? 'leafDeep' : 'leaf'
    const at: Point = [Math.cos(angle) * ring * 3.5, base + height, Math.sin(angle) * ring * 3.5]
    leaf.blob(at, size, role, { wind: 0.5, rough: 0.18, detail: 1 })
    for (let k = 0; k < looseLeaves; k++) looseLeaf(leaf, at, size, role)
  }
}

function branchWithRoots(solid: Builder, base: number, angle: number) {
  const dx = Math.cos(angle)
  const dz = Math.sin(angle)
  const branch = new CatmullRomCurve3([
    new Vector3(0, base + 2.5, 0),
    new Vector3(dx * 1.5, base + 3.5, dz * 1.5),
    new Vector3(dx * 3.3, base + 3.9, dz * 3.3),
  ])
  solid.add(new TubeGeometry(branch, 4, 0.18, 5), 'trunk', { shade: [0.7, 0.95] })
  for (let i = 0; i < 3; i++) {
    const from = branch.getPointAt(between(0.5, 0.95))
    const length = between(0.9, 2.2)
    const at: Point = [from.x + between(-0.2, 0.2), from.y - length / 2, from.z + between(-0.2, 0.2)]
    solid.cylinder(at, 0.02, 0.045, length, 'bark', { sides: 4 })
  }
}

/** Single leaves break up the round edge of each clump. */
function looseLeaf(leaf: Builder, center: Point, size: Point, role: Role) {
  const turn = between(0, FULL_TURN)
  const up = between(-0.85, 1)
  const out = Math.sqrt(1 - up * up)
  const normal = new Vector3(Math.cos(turn) * out, up, Math.sin(turn) * out)
  const across = new Vector3(between(-1, 1), between(-1, 1), between(-1, 1)).cross(normal).normalize()
  const along = normal.clone().addScaledVector(across, between(-0.4, 0.4))
  const length = between(0.22, 0.4)
  const width = length * 0.42

  const stem = new Vector3(...center).addScaledVector(normal.multiply(new Vector3(...size)), 0.98)
  const left = stem.clone().addScaledVector(across, width).toArray()
  const right = stem.clone().addScaledVector(across, -width).toArray()
  const tip = stem.clone().addScaledVector(along, length)
  tip.y -= 0.05
  const shade = between(0.8, 1.15) * lerp(0.75, 1.1, (up + 1) / 2)
  const color = random() < 0.25 ? 'leafWarm' : role
  leaf.triangle([left, right, tip.toArray()], color, shade, 0.8)
  leaf.triangle([right, left, tip.toArray()], color, shade, 0.8)
}

export function bush({ leaf }: PlantBuilders, flower?: Role) {
  for (let i = 0; i < 3; i++) {
    const at: Point = [between(-0.5, 0.5), 0.32, between(-0.4, 0.4)]
    const size: Point = [between(0.5, 0.75), between(0.4, 0.6), between(0.5, 0.7)]
    leaf.blob(at, size, i ? 'leaf' : 'leafDeep', { wind: 0.35, detail: 1, rough: 0.2 })
  }
  if (!flower) return
  for (let i = 0; i < 9; i++) {
    const angle = between(0, FULL_TURN)
    const out = between(0.3, 0.85)
    const at: Point = [Math.cos(angle) * out, between(0.35, 0.85), Math.sin(angle) * out]
    leaf.blob(at, [0.1, 0.1, 0.1], flower, { detail: 0, wind: 0.35, shade: [0.95, 1.15] })
  }
}

/** The tall dark trees where the wolf hides. */
export function pine({ solid, leaf }: PlantBuilders, detail = 1) {
  solid.cylinder([0, 1.5, 0], 0.22, 0.12, 3.2, 'trunk', { sides: 6 })
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.3
    const out = i < 4 ? 0.55 : 0.1
    const width = 1.05 - i * 0.1
    leaf.blob(
      [Math.cos(angle) * out, 2.3 + i * 0.52, Math.sin(angle) * out],
      [width, 0.62, width],
      i % 2 ? 'leaf' : 'leafDeep',
      { wind: 0.4 + i * 0.12, rough: 0.24, detail },
    )
  }
}
