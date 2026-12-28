import { Group, Mesh } from 'three'
import type { Role } from '../look'
import { noise, seededRandom } from '../math'
import { Builder, type Point } from '../world/builder'
import { POND } from '../world/ground'
import { grassRole } from '../world/land'
import { materials } from '../world/material'
import { BANK_ENDS, shoreAt, WATER } from './shore'

const { next: random, between } = seededRandom(31)
const FULL_TURN = Math.PI * 2

const PARTS = 72
const RINGS = [3.6, 4.3, 4.8, 5.2, 5.55, 5.9, 6.25, 6.6, 7, 7.45, 7.9, 8.4, 8.9, BANK_ENDS]

/** Small pieces of ground round the water. The land under it was made to be seen from the hill. */
function ground(land: Builder) {
  const at = (ring: number, part: number): Point => {
    const wobble = ring > 0 && ring < RINGS.length - 1 ? 0.24 : 0
    const i = part % PARTS
    const angle = ((i + (ring % 2) * 0.5 + (noise(i * 2.3, ring * 3.1) - 0.5) * wobble) / PARTS) * FULL_TURN
    const out = RINGS[ring] + (noise(i * 1.9 + 30, ring * 2.7) - 0.5) * wobble
    const [x, z] = [POND.x + Math.cos(angle) * out, POND.z + Math.sin(angle) * out]
    // Its last edge goes into the land, so no step shows.
    return [x, shoreAt(x, z) - (ring === RINGS.length - 1 ? 0.35 : 0), z]
  }
  const face = (a: Point, b: Point, c: Point) => {
    const [x, y, z] = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3)
    const up = y - WATER
    const patchy = noise(x * 0.9 + 3, z * 0.9)
    const role: Role = up < 0.06 ? 'dirtDark' : up < 0.2 + patchy * 0.16 ? 'sand' : grassRole(x, z)
    land.triangle([a, b, c], role, (up < 0.02 ? 0.72 : 1) * (0.93 + random() * 0.14))
  }
  for (let ring = 0; ring < RINGS.length - 1; ring++) {
    for (let part = 0; part < PARTS; part++) {
      const shift = ring % 2
      const [near, next] = [at(ring, part), at(ring, part + 1)]
      const [far, farNext] = [at(ring + 1, part + shift), at(ring + 1, part + 1 + shift)]
      if (shift) {
        face(near, next, far)
        face(near, far, at(ring + 1, part))
      } else {
        face(near, next, far)
        face(next, farNext, far)
      }
    }
  }
}

/** An open lotus on the water, or a bud. */
function lotus(b: Builder, x: number, z: number, size: number, open = 1) {
  const RINGS_OF_PETALS = [
    { count: 8, lean: 1.15, length: 0.27, wide: 0.085, shade: 0.94 },
    { count: 7, lean: 0.72, length: 0.26, wide: 0.08, shade: 1.06 },
    { count: 5, lean: 0.34, length: 0.23, wide: 0.07, shade: 1.18 },
  ]
  b.push([x, WATER + 0.05, z], between(0, 6), size)
  RINGS_OF_PETALS.forEach(({ count, lean, length, wide, shade }, ring) => {
    for (let i = 0; i < count; i++) {
      const angle = ((i + ring * 0.5) / count) * FULL_TURN
      const tilt = lean * open + 0.1
      const point = (k: number, side: number): Point => {
        // A petal bends up again near its tip.
        const out = 0.03 + Math.sin(tilt) * length * k - side * side * 2.2
        const up = Math.cos(tilt) * length * k + k * k * 0.06 * open + side * side * 3
        return [Math.cos(angle) * out - Math.sin(angle) * side, up, Math.sin(angle) * out + Math.cos(angle) * side]
      }
      const [root, left, right, tip] = [point(0, 0), point(0.55, wide), point(0.55, -wide), point(1, 0)]
      const [dark, light] = [shade * 0.8, shade * 1.3]
      // Seen from inside and from outside.
      b.triangle([root, left, tip], 'lotus', [dark, shade, light])
      b.triangle([root, tip, right], 'lotus', [dark, light, shade * 0.93])
      b.triangle([left, root, tip], 'lotus', [shade * 0.9, dark, light])
      b.triangle([tip, root, right], 'lotus', [light, dark, shade * 0.85])
    }
  })
  if (open > 0.6) b.cylinder([0, 0.06, 0], 0.045, 0.065, 0.09, 'mustard', { sides: 7, shade: [0.9, 1.2] })
  b.pop()
}

/** A round leaf with a cut in it, flat on the water. */
function pad(b: Builder, x: number, z: number, radius: number) {
  const turn = between(0, FULL_TURN)
  const parts = 11
  const edge = (i: number): Point => {
    const angle = turn + 0.22 + (i / parts) * (FULL_TURN - 0.44)
    const out = radius * (0.95 + 0.1 * noise(i * 1.7, x))
    return [x + Math.cos(angle) * out, WATER + 0.035 + 0.02 * noise(i, z), z + Math.sin(angle) * out]
  }
  const middle: Point = [x, WATER + 0.03, z]
  for (let i = 0; i < parts; i++) {
    const shade = i % 2 ? 1.02 : 0.9
    b.triangle([middle, edge(i + 1), edge(i)], 'leafDeep', [shade * 1.12, shade, shade])
    // Its thin side.
    const [from, to] = [edge(i), edge(i + 1)]
    const [low, lowTo] = [from, to].map(([px, , pz]): Point => [px, WATER - 0.02, pz])
    b.quad([low, from, to, lowTo], 'leafDeep', 0.62)
  }
}

/** Tall leaves that grow out of the water's edge, some with a brown top. */
function reeds(solid: Builder, leaf: Builder, x: number, z: number, count: number, size: number) {
  for (let i = 0; i < count; i++) {
    const angle = between(0, FULL_TURN)
    const out = Math.sqrt(random()) * 0.34 * size
    const [px, pz] = [x + Math.cos(angle) * out, z + Math.sin(angle) * out]
    const y = Math.max(WATER, shoreAt(px, pz)) - 0.12
    const height = between(0.6, 1.15) * size
    const lean = between(0.08, 0.3) * size
    const half = 0.028 * size
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)]
    const at = (k: number, side: number): Point => [
      px + dx * lean * k * k - dz * half * side * (1 - k * 0.5), y + height * k, pz + dz * lean * k * k + dx * half * side * (1 - k * 0.5),
    ]
    const role: Role = i % 3 ? 'leaf' : 'palm'
    for (const side of [1, -1]) {
      leaf.quad([at(0, -side), at(0, side), at(0.6, side), at(0.6, -side)], role, [0.6, 0.6, 0.95, 0.95], 0.2)
      leaf.triangle([at(0.6, -side), at(0.6, side), at(1, 0)], role, [0.95, 0.95, 1.2], 0.45)
    }
    if (i % 4 === 0) {
      const [tx, ty, tz] = at(0.96, 0)
      solid.cylinder([tx, ty + 0.05, tz], 0.036 * size, 0.032 * size, 0.24 * size, 'trunk', { sides: 6, shade: [0.8, 1.1] })
    }
  }
}

function tuft(leaf: Builder, x: number, z: number) {
  const y = shoreAt(x, z) - 0.02
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * FULL_TURN + random()
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)]
    const height = between(0.14, 0.3)
    const [px, pz] = [x + dx * 0.07, z + dz * 0.07]
    const [a, b]: Point[] = [[px - dz * 0.026, y, pz + dx * 0.026], [px + dz * 0.026, y, pz - dx * 0.026]]
    const tip: Point = [px + dx * 0.14, y + height, pz + dz * 0.14]
    leaf.triangle([a, b, tip], 'grass', [0.85, 0.85, 1.35], 0.4)
    leaf.triangle([b, a, tip], 'grass', [0.8, 0.8, 1.25], 0.4)
  }
}

/** The cut end of a log is lighter, with rings. */
function log(b: Builder, at: Point, turn: number, length: number, radius: number) {
  b.push(at, turn)
  const lying: Point = [0, 0, Math.PI / 2]
  b.cylinder([0, 0, 0], radius, radius * 0.95, length, 'trunk', { sides: 8, rot: lying, jitter: 0.12, shade: [0.72, 1.15] })
  for (const side of [1, -1]) {
    const end = (length / 2) * side
    b.cylinder([end, 0, 0], radius * 0.88, radius * 0.88, 0.02, 'cutWood', { sides: 8, rot: lying, shade: [1, 1.08] })
    b.cylinder([end + side * 0.004, 0, 0], radius * 0.5, radius * 0.5, 0.02, 'woodLight', { sides: 8, rot: lying, shade: [1.1, 1.15] })
    b.cylinder([end + side * 0.008, 0, 0], radius * 0.36, radius * 0.36, 0.02, 'cutWood', { sides: 8, rot: lying, shade: [1, 1.08] })
  }
  b.pop()
}

/** Where he works: a stump, a pile of cut logs, and chips on the ground. */
export const STUMP = { x: 21.75, z: -46.3 }
export const LOGS = { x: 22.3, z: -45.2 }

function wood(b: Builder) {
  const stumpY = shoreAt(STUMP.x, STUMP.z)
  b.cylinder([STUMP.x, stumpY + 0.17, STUMP.z], 0.36, 0.27, 0.44, 'trunk', { sides: 9, jitter: 0.12, shade: [0.65, 1.08] })
  for (const [radius, y, role] of [[0.255, 0.395, 'cutWood'], [0.17, 0.4, 'woodLight'], [0.13, 0.405, 'cutWood'], [0.05, 0.41, 'woodLight']] as const) {
    b.cylinder([STUMP.x, stumpY + y, STUMP.z], radius, radius, 0.02, role, { sides: 9, shade: [1, 1.06] })
  }
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.3 + 0.3
    b.cylinder([STUMP.x + Math.cos(angle) * 0.34, stumpY + 0.03, STUMP.z + Math.sin(angle) * 0.34], 0.1, 0.05, 0.36, 'trunk', {
      sides: 5, rot: [Math.sin(angle) * -1, 0, Math.cos(angle) * 1], shade: [0.62, 0.95],
    })
  }

  const turn = 0.42
  const y = shoreAt(LOGS.x, LOGS.z)
  const across = (k: number, up: number, along = 0): Point => [
    LOGS.x + Math.sin(turn) * k + Math.cos(turn) * along, y + up, LOGS.z + Math.cos(turn) * k - Math.sin(turn) * along,
  ]
  log(b, across(-0.31, 0.14), turn, 1.12, 0.155)
  log(b, across(0, 0.13, 0.05), turn, 1.05, 0.15)
  log(b, across(0.3, 0.13, -0.04), turn, 1.15, 0.15)
  log(b, across(-0.15, 0.39, 0.03), turn, 1.08, 0.145)
  log(b, across(0.15, 0.38, -0.05), turn, 1.02, 0.14)
  log(b, across(0, 0.62, 0.04), turn, 1, 0.135)

  for (let i = 0; i < 16; i++) {
    const angle = between(0, FULL_TURN)
    const out = between(0.45, 1.05)
    const [x, z] = [STUMP.x + Math.cos(angle) * out, STUMP.z + Math.sin(angle) * out]
    b.box([x, shoreAt(x, z) + 0.015, z], [between(0.05, 0.1), 0.02, between(0.03, 0.05)], 'cutWood', { rot: [0, between(0, 3), between(-0.2, 0.2)] })
  }
}

const polar = (degrees: number, out: number) => {
  const angle = (degrees / 180) * Math.PI
  return [POND.x + Math.cos(angle) * out, POND.z + Math.sin(angle) * out] as const
}

/** The pond as you see it when you stand beside it. */
export function makeBank() {
  const land = new Builder()
  const solid = new Builder()
  const leaf = new Builder()
  ground(land)
  wood(solid)

  // Angles go from east (0) to south (90). He stands in the north, at -70 or so, and looks south.
  for (const [degrees, out, count, size] of [
    [-128, 5.35, 12, 1], [-140, 5.7, 9, 0.8], [-22, 5.4, 12, 1.05], [-8, 5.7, 8, 0.85], [62, 5.4, 12, 1.1], [74, 5.6, 9, 0.9],
    [128, 5.5, 13, 1.15], [141, 5.4, 8, 0.85], [178, 5.5, 10, 1],
  ] as const) reeds(solid, leaf, ...polar(degrees, out), count, size)

  for (const [degrees, out, size] of [
    [-112, 5.75, 0.26], [-107, 5.55, 0.15], [-40, 5.7, 0.3], [-34, 5.5, 0.17], [22, 5.7, 0.34], [33, 5.6, 0.2], [96, 5.7, 0.38],
    [104, 5.5, 0.2], [112, 5.8, 0.26], [158, 5.7, 0.32], [-160, 5.7, 0.28], [50, 6.3, 0.3], [84, 6.5, 0.2],
  ] as const) {
    const [x, z] = polar(degrees, out)
    solid.blob([x, shoreAt(x, z) + size * 0.2, z], [size, size * 0.65, size * 0.8], 'stone', { rough: 0.2, shade: [0.62, 1.08] })
  }

  for (const [degrees, out, radius, flower] of [
    [-118, 3.7, 0.42, 1], [-128, 4.3, 0.33, 0], [-30, 3.9, 0.44, 1], [-18, 4.5, 0.34, 0.25], [-6, 3.6, 0.36, 0], [44, 3.6, 0.46, 1], [58, 4.2, 0.36, 0],
    [82, 3.5, 0.42, 0.3], [102, 4.1, 0.46, 1], [118, 3.4, 0.38, 0], [150, 4, 0.44, 1], [164, 3.3, 0.34, 0], [-164, 4.2, 0.4, 0.3],
  ] as const) {
    const [x, z] = polar(degrees, out)
    pad(solid, x, z, radius)
    if (flower) lotus(solid, x + radius * 0.2, z, flower === 1 ? between(0.95, 1.15) : 0.8, flower)
  }

  for (let i = 0; i < 420; i++) {
    const [x, z] = polar(between(0, 360), between(6.2, 9))
    const isWorkplace = Math.hypot(x - STUMP.x, z - STUMP.z) < 0.6 || Math.hypot(x - LOGS.x, z - LOGS.z) < 0.8
    if (!isWorkplace && shoreAt(x, z) - WATER > 0.2) tuft(leaf, x, z)
  }

  const group = new Group()
  for (const [builder, material] of [[land, materials.solid], [solid, materials.solid], [leaf, materials.leaf]] as const) {
    const mesh = new Mesh(builder.build(), material)
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    group.add(mesh)
  }
  return group
}
