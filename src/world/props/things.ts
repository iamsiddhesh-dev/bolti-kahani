import { TorusGeometry } from 'three'
import type { Role } from '../../look'
import type { Builder, Point, Quad } from '../builder'
import { propRandom } from '../random'

const { between } = propRandom
const SIDEWAYS = Math.PI / 2

function pot(b: Builder, x: number, y: number, z: number, size: number) {
  b.blob([x, y + 0.24 * size, z], [0.3 * size, 0.26 * size, 0.3 * size], 'clay', { rough: 0.02 })
  b.cylinder([x, y + 0.52 * size, z], 0.13 * size, 0.17 * size, 0.12 * size, 'clay', { sides: 8, shade: [0.8, 1.1] })
}

export function pots(b: Builder) {
  pot(b, 0, 0, 0, 1.2)
  pot(b, 0.7, 0, 0.15, 1)
  pot(b, 0.32, 0, 0.6, 0.85)
  pot(b, 0, 0.62, 0, 0.9)
}

export function well(b: Builder) {
  for (let i = 0; i < 12; i++) {
    for (let row = 0; row < 3; row++) {
      const angle = (i / 12) * Math.PI * 2 + row * 0.26
      b.box([Math.cos(angle) * 1.25, 0.18 + row * 0.32, Math.sin(angle) * 1.25], [0.34, 0.3, 0.66], 'stone', {
        rot: [0, -angle, 0],
        jitter: 0.12,
      })
    }
  }
  b.cylinder([0, 0.45, 0], 1.1, 1.1, 0.05, 'water', { sides: 12 })
  for (const side of [-1, 1]) b.cylinder([side * 1.35, 1.35, 0], 0.09, 0.07, 2.7, 'wood', { sides: 5 })
  b.cylinder([0, 2.55, 0], 0.07, 0.07, 3.1, 'woodLight', { rot: [0, 0, SIDEWAYS], sides: 5 })
  // Pulley, rope and bucket.
  b.cylinder([0, 2.2, 0], 0.26, 0.26, 0.12, 'wood', { rot: [SIDEWAYS, 0, 0], sides: 9 })
  b.cylinder([0.26, 1.7, 0], 0.02, 0.02, 1.1, 'hay', { sides: 3 })
  b.cylinder([0.26, 1.1, 0], 0.13, 0.18, 0.28, 'iron', { sides: 7 })
}

/** A rope bed. */
export function charpai(b: Builder) {
  for (const x of [-0.9, 0.9]) {
    for (const z of [-0.45, 0.45]) b.cylinder([x, 0.26, z], 0.06, 0.07, 0.54, 'doorRed', { sides: 5 })
  }
  for (const z of [-0.45, 0.45]) b.box([0, 0.46, z], [1.9, 0.08, 0.08], 'wood')
  for (const x of [-0.9, 0.9]) b.box([x, 0.46, 0], [0.08, 0.08, 0.95], 'wood')
  for (let i = 0; i < 9; i++) {
    b.box([-0.8 + i * 0.2, 0.47, 0], [0.13, 0.03, 0.85], i % 2 ? 'whiteCloth' : 'hay')
  }
}

function cartWheel(b: Builder, x: number) {
  b.add(new TorusGeometry(0.72, 0.075, 5, 14), 'wood', { at: [x, 0.76, 0], rot: [0, SIDEWAYS, 0], shade: [0.8, 1.1] })
  for (let i = 0; i < 4; i++) {
    b.box([x, 0.76, 0], [0.06, 1.36, 0.08], 'woodLight', { rot: [(i * Math.PI) / 4, 0, 0] })
  }
  b.cylinder([x, 0.76, 0], 0.15, 0.15, 0.2, 'doorRed', { rot: [0, 0, SIDEWAYS], sides: 8 })
}

export function cart(b: Builder) {
  cartWheel(b, -0.85)
  cartWheel(b, 0.85)
  b.box([0, 0.98, 0], [1.4, 0.1, 2.5], 'woodLight')
  for (const x of [-0.65, 0.65]) {
    b.box([x, 1.35, 0], [0.07, 0.09, 2.5], 'doorBlue')
    for (const z of [-1.1, -0.4, 0.4, 1.1]) b.box([x, 1.17, z], [0.06, 0.4, 0.06], 'mustard')
  }
  for (const x of [-0.35, 0.35]) b.box([x, 0.86, 2.3], [0.09, 0.09, 2.6], 'wood', { rot: [0.08, 0, 0] })
  b.blob([0, 1.35, -0.2], [0.75, 0.55, 1.1], 'hay', { rough: 0.2 })
}

export function haystack(b: Builder) {
  b.cylinder([0, 0.7, 0], 1.1, 1.25, 1.4, 'hay', { sides: 10, jitter: 0.12 })
  b.cylinder([0, 1.95, 0], 1.4, 0.12, 1.3, 'thatch', { sides: 10, jitter: 0.12 })
  b.cylinder([0, 2.7, 0], 0.05, 0.03, 0.5, 'wood', { sides: 4 })
}

export function handPump(b: Builder) {
  b.box([0, 0.07, 0.2], [1.6, 0.14, 1.9], 'stone')
  b.cylinder([0, 0.75, 0], 0.1, 0.1, 1.3, 'doorBlue', { sides: 7 })
  b.cylinder([0, 1.5, 0], 0.16, 0.18, 0.36, 'doorBlue', { sides: 7 })
  b.cylinder([0, 1.05, 0.25], 0.06, 0.05, 0.5, 'doorBlue', { rot: [1.3, 0, 0], sides: 6 })
  b.box([0, 1.72, -0.35], [0.06, 0.06, 1.2], 'iron', { rot: [0.35, 0, 0] })
  b.cylinder([0, 0.3, 0.6], 0.17, 0.23, 0.34, 'mustard', { sides: 8 })
}

const CLOTHS: Role[] = ['pinkCloth', 'mustard', 'tealCloth', 'redCloth']

export function clothesline(b: Builder, length = 5) {
  const rope = 2.12
  for (const side of [-1, 1]) b.cylinder([(side * length) / 2, 1.1, 0], 0.06, 0.05, 2.3, 'wood', { sides: 5 })
  b.box([0, rope, 0], [length, 0.025, 0.025], 'whiteCloth')

  const spacing = length / (CLOTHS.length + 0.6)
  const folds = 5
  CLOTHS.forEach((role, i) => {
    const start = -length / 2 + 0.35 + i * spacing
    const width = spacing * 0.84
    const hem = rope - between(1, 1.5)
    for (let fold = 0; fold < folds; fold++) {
      const left = start + (width * fold) / folds
      const right = start + (width * (fold + 1)) / folds
      const zLeft = Math.sin(fold * 1.7) * 0.07
      const zRight = Math.sin((fold + 1) * 1.7) * 0.07
      const shade = fold % 2 ? 0.92 : 1.06
      for (const side of [1, -1]) {
        const lift = 0.012 * side
        const cloth: Quad = [[left, hem, zLeft], [right, hem, zRight], [right, rope, 0], [left, rope, 0]]
        const border: Quad = [
          [left, hem, zLeft + lift],
          [right, hem, zRight + lift],
          [right, hem + 0.12, zRight + lift],
          [left, hem + 0.12, zLeft + lift],
        ]
        b.quad(facing(cloth, side), role, shade, 1.1)
        b.quad(facing(border, side), 'marigold', 1.05, 1.1)
      }
    }
  })
}

const facing = ([a, b, c, d]: Quad, side: number): Quad => (side > 0 ? [a, b, c, d] : [b, a, d, c])

export function fence(b: Builder, length: number) {
  const posts = Math.round(length / 1.1)
  for (let i = 0; i <= posts; i++) {
    const at: Point = [-length / 2 + (length * i) / posts, 0.45, between(-0.05, 0.05)]
    const height = between(0.95, 1.25)
    b.cylinder(at, 0.07, 0.05, height, 'wood', { sides: 5, rot: [between(-0.08, 0.08), 0, between(-0.08, 0.08)] })
  }
  for (const y of [0.4, 0.78]) {
    b.box([0, y, 0], [length, 0.06, 0.05], 'woodLight', { rot: [0, 0, between(-0.01, 0.01)] })
  }
}

export function rock(b: Builder, size: number) {
  b.blob([0, size * 0.25, 0], [size, size * 0.7, size * 0.8], 'rock', { rough: 0.22, shade: [0.65, 1.12] })
}
