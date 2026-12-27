import type { Role } from '../look'
import { layeredNoise, noise, smooth } from '../math'
import type { Builder, Point } from './builder'
import { distanceToPath, heightAt, POND, VILLAGE } from './ground'
import { HILL_TREE, HOUSES, SQUARE_TREE } from './places'
import { landRandom } from './random'

const { next: random, between } = landRandom

/** Which green this bit of ground is. Grass blades use it too, so they match. */
export function grassRole(x: number, z: number): Role {
  const n = layeredNoise(x * 0.11 + 20, z * 0.11)
  return n > 0.6 ? 'grassDry' : n < 0.4 ? 'grassDeep' : 'grass'
}

const fromVillage = (x: number, z: number) => Math.hypot((x - VILLAGE.x) * 0.85, z - VILLAGE.z - 2)
const fromPond = (x: number, z: number) => Math.hypot(x - POND.x, z - POND.z)
export const isBare = (x: number, z: number) =>
  distanceToPath(x, z) < 1.55 || fromVillage(x, z) < 12 || fromPond(x, z) < POND.radius * 1.15

/** Dark ground under houses, trees and the well. */
const SHADED = [
  ...HOUSES.map(({ x, z, house }) => ({ x, z, radius: house.width * 0.95, dark: 0.42 })),
  { ...HILL_TREE, radius: 5.2, dark: 0.3 },
  { ...SQUARE_TREE, radius: 4.4, dark: 0.35 },
  { x: 1.6, z: -47.5, radius: 2.4, dark: 0.35 },
]
function brightness(x: number, z: number) {
  return SHADED.reduce((k, spot) => {
    const away = smooth(spot.radius * 0.45, spot.radius, Math.hypot(x - spot.x, z - spot.z))
    return k * (1 - spot.dark * (1 - away))
  }, 1)
}

function gridLines(from: number, to: number, stepAt: (value: number) => number) {
  const lines = [from]
  while (lines.at(-1)! < to) lines.push(lines.at(-1)! + stepAt(lines.at(-1)!))
  return lines
}

function groundRole(x: number, z: number, upright: number): Role {
  const n = layeredNoise(x * 0.11 + 20, z * 0.11)
  const onPath = distanceToPath(x, z) < 1.35
  if (onPath || fromVillage(x, z) < 8.5 + n * 5) return onPath || n > 0.52 ? 'dirt' : 'dirtDark'
  if (fromPond(x, z) < POND.radius * 1.12) return 'sand'
  if (upright < 0.74) return 'rock'
  return grassRole(x, z)
}

/** How much a triangle faces up: 1 is flat ground, 0 is a cliff. */
function uprightness(a: Point, b: Point, c: Point) {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const y = uz * vx - ux * vz
  return y / Math.hypot(uy * vz - uz * vy, y, ux * vy - uy * vx)
}

export function terrain(land: Builder) {
  // Small squares where the camera gets close, big ones far away.
  const xs = gridLines(-92, 92, (x) => (Math.abs(x) < 13 ? 0.8 : Math.abs(x) < 34 ? 1.5 : 2.7))
  const zs = gridLines(-130, 46, (z) => (z > -14 && z < 7 ? 0.8 : z > -62 && z < 12 ? 1.45 : 2.7))

  const pointAt = (i: number, j: number): Point => {
    const gapX = (xs[i + 1] ?? xs[i] + 1) - xs[i]
    const gapZ = (zs[j + 1] ?? zs[j] + 1) - zs[j]
    const wobble = Math.min(gapX, gapZ) * 0.6
    const x = xs[i] + (noise(i * 3.1, j * 1.7) - 0.5) * wobble
    const z = zs[j] + (noise(i * 1.3 + 50, j * 2.9) - 0.5) * wobble
    return [x, heightAt(x, z), z]
  }
  const points = zs.map((_, j) => xs.map((_, i) => pointAt(i, j)))

  const face = (a: Point, b: Point, c: Point) => {
    const x = (a[0] + b[0] + c[0]) / 3
    const z = (a[2] + b[2] + c[2]) / 3
    const shade = (0.94 + random() * 0.12) * (0.9 + 0.2 * layeredNoise(x * 0.05, z * 0.05 + 40))
    const at = (point: Point) => shade * brightness(point[0], point[2])
    land.triangle([a, b, c], groundRole(x, z, uprightness(a, b, c)), [at(a), at(b), at(c)])
  }
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const [a, b] = [points[j][i], points[j][i + 1]]
      const [c, d] = [points[j + 1][i], points[j + 1][i + 1]]
      // Cut every other square the other way, so no long lines show.
      if ((i + j) % 2) {
        face(a, c, b)
        face(b, c, d)
      } else {
        face(a, c, d)
        face(a, d, b)
      }
    }
  }
}

type Range = { distance: number; height: number; role: Role; seed: number }
const RANGES: Range[] = [
  { distance: 150, height: 26, role: 'hillNear', seed: 1 },
  { distance: 205, height: 40, role: 'hillMiddle', seed: 5 },
  { distance: 270, height: 62, role: 'hillFar', seed: 9 },
]

/** Three rings of flat hills all round. */
export function farHills(land: Builder) {
  const parts = 90
  for (const { distance, height, role, seed } of RANGES) {
    const topAt = (part: number) => {
      const i = part % parts
      return 6 + height * (0.35 + 0.9 * layeredNoise((i / parts) * 14 + seed * 7, seed)) * (i < 4 ? 0.9 : 1)
    }
    const at = (part: number, y: number, out: number): Point => {
      const angle = (part / parts) * 6.2832
      return [Math.cos(angle) * distance * out, y, Math.sin(angle) * distance * out - 34]
    }
    for (let i = 0; i < parts; i++) {
      const shade = between(0.94, 1.05)
      land.quad([at(i + 1, -14, 0.92), at(i, -14, 0.92), at(i, topAt(i), 1), at(i + 1, topAt(i + 1), 1)], role, [
        0.95 * shade,
        0.95 * shade,
        shade,
        shade,
      ])
    }
  }
}

type Field = { x: number; z: number; width: number; depth: number; turn: number; crop: Role; height: number }
const FIELDS: Field[] = [
  { x: -22, z: -33, width: 12, depth: 8, turn: 0.2, crop: 'mustard', height: 0.75 },
  { x: -34, z: -38, width: 9, depth: 9, turn: 0.2, crop: 'leafWarm', height: 0.5 },
  { x: -34, z: -26, width: 9, depth: 8, turn: 0.35, crop: 'palm', height: 0.55 },
  { x: 24, z: -25, width: 11, depth: 8, turn: -0.3, crop: 'mustard', height: 0.75 },
  { x: 34, z: -33, width: 9, depth: 9, turn: -0.25, crop: 'leafWarm', height: 0.5 },
  { x: 31, z: -46, width: 11, depth: 8, turn: -0.1, crop: 'mustard', height: 0.75 },
  { x: -31, z: -54, width: 9, depth: 9, turn: 0, crop: 'hay', height: 0.6 },
  { x: 23, z: -56, width: 8, depth: 9, turn: 0.1, crop: 'palm', height: 0.55 },
  { x: -9, z: -29, width: 7, depth: 7, turn: 0.4, crop: 'leafWarm', height: 0.45 },
]

export function fields(land: Builder) {
  for (const field of FIELDS) plantField(land, field)
}

/** Each row of crops is a long tent shape that follows the ground. */
function plantField(land: Builder, { x, z, width, depth, turn, crop, height }: Field) {
  const rows = Math.round(depth / 0.85)
  const parts = Math.round(width / 1.6)
  const halfRow = 0.36
  const at = (along: number, across: number, up: number): Point => {
    const px = x + along * Math.cos(turn) + across * Math.sin(turn)
    const pz = z - along * Math.sin(turn) + across * Math.cos(turn)
    return [px, heightAt(px, pz) + up, pz]
  }
  for (let row = 0; row < rows; row++) {
    const middle = -depth / 2 + (row + 0.5) * (depth / rows)
    for (let part = 0; part < parts; part++) {
      const from = -width / 2 + (width * part) / parts
      const to = from + width / parts
      const top = height * between(0.85, 1.1)
      const shade = between(0.9, 1.08)
      const near = middle + halfRow
      const far = middle - halfRow
      land.quad([at(from, near, 0), at(to, near, 0), at(to, middle, top), at(from, middle, top)], crop, [
        0.62, 0.62, shade, shade,
      ])
      land.quad([at(to, far, 0), at(from, far, 0), at(from, middle, top), at(to, middle, top)], crop, [
        0.55, 0.55, shade, shade,
      ])
    }
  }
}

/** The water, and its lily pads in their own mesh: a story that plays right here has better ones. */
export function pond(land: Builder, lilies: Builder) {
  const y = heightAt(POND.x, POND.z) + 0.5
  const parts = 18
  const shore = (part: number): Point => {
    const angle = (part / parts) * 6.2832
    const uneven = 0.94 + 0.12 * noise(Math.cos(angle) * 2 + 5, Math.sin(angle) * 2)
    return [POND.x + Math.cos(angle) * POND.radius * uneven, y, POND.z + Math.sin(angle) * POND.radius * 0.95]
  }
  for (let i = 0; i < parts; i++) land.triangle([[POND.x, y, POND.z], shore(i + 1), shore(i)], 'water', 1.05)

  for (let i = 0; i < 12; i++) {
    const angle = between(0, 6.28)
    const out = between(2.5, 5)
    const x = POND.x + Math.cos(angle) * out
    const z = POND.z + Math.sin(angle) * out
    lilies.cylinder([x, y + 0.03, z], 0.4, 0.4, 0.04, 'leafDeep', { sides: 7 })
    if (i % 2) lilies.blob([x, y + 0.16, z], [0.18, 0.16, 0.18], 'pinkCloth', { detail: 0, shade: [0.9, 1.25] })
  }
}
