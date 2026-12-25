import type { Role } from '../../look'
import { lerp } from '../../math'
import type { Builder, Point, Quad } from '../builder'
import { propRandom } from '../random'

const { next: random, between } = propRandom

export type House = {
  width: number
  depth: number
  height: number
  wall: Role
  door: Role
  roof: 'tile' | 'thatch'
  porch?: boolean
}

/** Painted triangles and dots along the foot of a wall, like village wall art. */
function wallArt(b: Builder, width: number, z: number, y: number) {
  const count = Math.floor(width / 0.42)
  const step = width / count
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + step * (i + 0.5)
    b.triangle([[x - 0.14, y, z], [x + 0.14, y, z], [x, y + 0.22, z]], 'motif')
    b.quad(
      [[x - 0.035, y + 0.3, z], [x + 0.035, y + 0.3, z], [x + 0.035, y + 0.37, z], [x - 0.035, y + 0.37, z]],
      'motif',
    )
  }
}

function tileRoof(b: Builder, width: number, depth: number, y: number, rise: number) {
  const rows = 6
  const halfWidth = width / 2 + 0.55
  const halfDepth = depth / 2 + 0.75
  const columns = Math.round((halfWidth * 2) / 0.55)
  const tileWidth = (halfWidth * 2) / columns

  for (const side of [1, -1]) {
    for (let row = 0; row < rows; row++) {
      const low = row / rows
      const high = Math.min((row + 1.18) / rows, 1)
      const zLow = halfDepth * (1 - low) * side
      const zHigh = halfDepth * (1 - high) * side
      const yLow = y + rise * low + 0.1
      const yHigh = y + rise * high + 0.02

      for (let column = 0; column < columns; column++) {
        const left = -halfWidth + column * tileWidth
        const right = left + tileWidth
        const middle = (left + right) / 2
        const shade = between(0.84, 1.08) * lerp(0.9, 1.06, low)
        const role: Role = random() < 0.14 ? 'tileDark' : 'tile'
        // Each tile is two faces that meet in a ridge.
        const leftLow: Point = [left, yLow, zLow]
        const ridgeLow: Point = [middle, yLow + 0.1, zLow]
        const rightLow: Point = [right, yLow, zLow]
        const leftHigh: Point = [left, yHigh, zHigh]
        const ridgeHigh: Point = [middle, yHigh + 0.1, zHigh]
        const rightHigh: Point = [right, yHigh, zHigh]
        if (side > 0) {
          b.quad([leftLow, ridgeLow, ridgeHigh, leftHigh], role, shade * 0.94)
          b.quad([ridgeLow, rightLow, rightHigh, ridgeHigh], role, shade)
        } else {
          b.quad([ridgeLow, leftLow, leftHigh, ridgeHigh], role, shade * 0.94)
          b.quad([rightLow, ridgeLow, ridgeHigh, rightHigh], role, shade)
        }
      }
    }
  }
  b.box([0, y + rise + 0.13, 0], [halfWidth * 2 + 0.1, 0.2, 0.34], 'tileDark')

  for (const side of [1, -1]) {
    const x = halfWidth * side
    const z = halfDepth * side
    b.quad([[-x, y, z], [-x, y + rise, 0], [x, y + rise, 0], [x, y, z]], 'dark', 0.8)
  }
}

function thatchRoof(b: Builder, width: number, depth: number, y: number, rise: number) {
  const layers = 4
  const strips = 7
  for (let layer = 0; layer < layers; layer++) {
    const up = layer / layers
    const size = 1 - up * 0.78
    const x = (width / 2 + 0.75) * size
    const z = (depth / 2 + 0.75) * size
    const yLow = y + rise * up * 0.86 - 0.12
    const yHigh = yLow + rise * 0.42
    const corners = (x: number, y: number, z: number): Point[] => [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]]
    const low = corners(x, yLow, z)
    const high = corners(x * 0.62, yHigh, z * 0.62)

    for (let side = 0; side < 4; side++) {
      const along = (ring: Point[], k: number) =>
        ring[side].map((value, axis) => lerp(value, ring[(side + 1) % 4][axis], k)) as Point
      for (let strip = 0; strip < strips; strip++) {
        const from = strip / strips
        const to = (strip + 1) / strips
        const droop = between(-0.16, 0.02)
        const shade = between(0.86, 1.08)
        const a = along(low, from)
        const c = along(low, to)
        a[1] += droop
        c[1] += droop
        b.quad([a, c, along(high, to), along(high, from)], layer % 2 ? 'thatch' : 'hay', [
          shade * 0.78,
          shade * 0.78,
          shade,
          shade,
        ])
      }
    }
  }
}

function door(b: Builder, x: number, front: number, role: Role) {
  b.box([x, 1.35, front + 0.05], [1.26, 2.02, 0.12], 'motif')
  b.box([x, 1.3, front + 0.1], [0.98, 1.84, 0.1], role)
  b.box([x, 1.3, front + 0.16], [0.06, 1.84, 0.04], 'dark')
  b.box([x, 2.45, front + 0.12], [1.5, 0.14, 0.2], 'woodLight')
  // A string of marigolds hangs over it.
  for (let i = -3; i <= 3; i++) {
    const sag = (Math.abs(i) === 3 ? 0 : 0.05) + (9 - i * i) * 0.012
    b.blob([x + i * 0.2, 2.34 - sag, front + 0.24], [0.1, 0.1, 0.1], i % 2 ? 'marigold' : 'mustard', {
      detail: 0,
      shade: [0.9, 1.1],
    })
  }
}

function barredWindow(b: Builder, x: number, front: number) {
  b.box([x, 1.95, front + 0.04], [1.02, 0.94, 0.12], 'motif')
  b.box([x, 1.95, front + 0.09], [0.78, 0.7, 0.08], 'dark')
  for (const i of [-1, 0, 1]) b.box([x + i * 0.2, 1.95, front + 0.14], [0.05, 0.7, 0.05], 'woodLight')
}

function porch(b: Builder, width: number, front: number) {
  for (const x of [-width / 2 + 0.15, 0.35, width / 2 - 0.15]) {
    b.cylinder([x, 1.45, front + 1.35], 0.1, 0.08, 2.1, 'wood', { sides: 5 })
  }
  const wall = front + 0.05
  const edge = front + 1.75
  const strips = 9
  const stripWidth = (width + 0.6) / strips
  for (let i = 0; i < strips; i++) {
    const left = -width / 2 - 0.3 + ((width + 0.6) * i) / strips
    const right = left + stripWidth
    const shade = between(0.84, 1.05)
    const strip: Quad = [[left, 2.45, edge], [right, 2.45, edge], [right, 2.98, wall], [left, 2.98, wall]]
    b.quad(strip, i % 2 ? 'thatch' : 'hay', [shade * 0.85, shade * 0.85, shade, shade])
  }
  b.box([0, 2.46, edge - 0.3], [width + 0.4, 0.1, 0.1], 'wood')
}

export function house(b: Builder, { width, depth, height, wall, door: doorRole, roof, porch: hasPorch }: House) {
  const front = depth / 2
  b.box([0, 0.15, 0.35], [width + 0.7, 0.6, depth + 1.5], 'dirtDark', { shade: [0.7, 1.05] })
  b.box([0, height / 2 + 0.4, 0], [width, height, depth], wall, { shade: [0.8, 1.04], jitter: 0.02 })
  b.box([0, 0.75, 0], [width + 0.06, 0.7, depth + 0.06], 'geru', { shade: [0.85, 1] })
  wallArt(b, width - 0.3, front + 0.045, 1.14)
  door(b, -width * 0.18, front, doorRole)
  barredWindow(b, width * 0.26, front)

  const top = height + 0.4
  if (roof === 'tile') {
    const rise = depth * 0.36
    for (const side of [1, -1]) {
      const x = (width / 2) * side
      const z = front * side
      b.triangle([[x, top, z], [x, top, -z], [x, top + rise * 0.86, 0]], wall, [0.9, 0.9, 1.02])
    }
    tileRoof(b, width, depth, top - 0.12, rise)
  } else {
    thatchRoof(b, width, depth, top - 0.1, depth * 0.52)
  }
  if (hasPorch) porch(b, width, front)
}
