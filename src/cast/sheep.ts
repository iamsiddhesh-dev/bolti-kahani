import { Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type EulerOrder } from 'three'
import { clamp, lerp, smooth } from '../math'
import type { Point } from '../world/builder'
import { Builder } from '../world/builder'
import { heightAt, onGround } from '../world/ground'
import { materials } from '../world/material'

export type Sheep = {
  x: number
  z: number
  turn: number
  size: number
  /** For a sheep on the move: how fast, in metres a second, and how far it has come. */
  pace?: number
  walked?: number
  /** 0 awake to 1 fast asleep, standing up. */
  nap?: number
}
export const FLOCK: Sheep[] = [
  { x: -2.6, z: -3.4, turn: 0.6, size: 1 },
  { x: -4.4, z: -1.6, turn: 2.2, size: 1.08 },
  { x: 2.7, z: -2.2, turn: -0.9, size: 0.95 },
  { x: -5.6, z: -4.6, turn: -0.4, size: 1 },
  { x: 3.9, z: 0.9, turn: 2.6, size: 1.05 },
  { x: -3.5, z: -2.6, turn: 2.0, size: 0.66 },
  { x: 4.6, z: -5.2, turn: 0.3, size: 1 },
]
/** Close together behind the boy, away from the wolf. */
export const HIDING: Sheep[] = [
  { x: 1.3, z: 0.15 }, { x: 2.1, z: -0.7 }, { x: 2.2, z: 0.55 }, { x: 3.1, z: -0.2 },
  { x: 2, z: 1.7 }, { x: 0.8, z: -0.7 }, { x: 3.2, z: 1.1 },
].map((spot, i) => ({ ...spot, turn: 2 + ((i * 0.7) % 1.1), size: FLOCK[i].size }))

// Each curl of wool: where it is, then its size.
const CURLS = [
  [0.2, 0.66, 0.24, 0.2], [-0.2, 0.66, 0.24, 0.2], [0.22, 0.68, -0.08, 0.21], [-0.22, 0.68, -0.08, 0.21],
  [0.17, 0.66, -0.36, 0.2], [-0.17, 0.66, -0.36, 0.2], [0, 0.8, 0.12, 0.21], [0, 0.8, -0.2, 0.21],
  [0.24, 0.48, 0.14, 0.18], [-0.24, 0.48, 0.14, 0.18], [0.24, 0.48, -0.22, 0.18], [-0.24, 0.48, -0.22, 0.18],
  [0, 0.62, 0.42, 0.2], [0, 0.6, -0.54, 0.13],
]
const WOOL = { rough: 0.1, shade: [0.8, 1.1] as [number, number], jitter: 0.02 }
const SKIN = { rough: 0.03, shade: [0.95, 1.25] as [number, number] }

function bodyShape() {
  const b = new Builder()
  b.blob([0, 0.56, 0], [0.33, 0.3, 0.46], 'whiteCloth', WOOL)
  for (const [x, y, z, size] of CURLS) b.blob([x, y, z], [size, size * 0.92, size], 'whiteCloth', WOOL)
  return b.build()
}

function headShape() {
  const b = new Builder()
  b.blob([0, 0, 0.14], [0.125, 0.13, 0.19], 'dark', SKIN)
  b.blob([0, -0.05, 0.27], [0.085, 0.075, 0.09], 'dark', SKIN)
  for (const side of [-1, 1]) {
    b.blob([0.17 * side, 0.03, 0.04], [0.1, 0.035, 0.055], 'dark', SKIN) // ear
    // The head is lumpy, and its left side is further back.
    const front = side > 0 ? 0.233 : 0.248
    // Both eyes look forward, so one sheep has two of them from the front and from half the side.
    b.blob([0.064 * side, 0.068, front], [0.031, 0.035, 0.026], 'cloud', { rough: 0, detail: 1, shade: [1, 1] })
    b.blob([0.065 * side, 0.07, front + 0.021], [0.019, 0.022, 0.012], 'dark', { rough: 0, detail: 1, shade: [0.4, 0.4] })
  }
  b.blob([0, 0.14, 0.04], [0.14, 0.1, 0.13], 'whiteCloth', WOOL)
  // Red collar and a brass bell.
  b.cylinder([0, -0.13, 0], 0.15, 0.14, 0.05, 'doorRed', { sides: 9, rot: [0.9, 0, 0] })
  b.blob([0, -0.2, 0.1], [0.045, 0.05, 0.045], 'marigold', { rough: 0, detail: 0 })
  return b.build()
}

function legShape() {
  const b = new Builder()
  b.cylinder([0, -0.15, 0], 0.042, 0.055, 0.32, 'dark', { sides: 6, shade: [0.9, 1.15] })
  return b.build()
}

/** What the scene does to the sheep. */
export type SheepMood = {
  /** Heads up, looking round. */
  alert: boolean
  /** 0 calm to 1 jumping. The sheep further down the list can start later. */
  fright: (index: number) => number
}
export const CALM: SheepMood = { alert: false, fright: () => 0 }

const HALF_LENGTH = 0.3

/** Our own woolly sheep: three small shapes shared by the whole flock, so three draw calls. */
export function makeSheep() {
  const makePart = (shape: ReturnType<Builder['build']>, count: number) => {
    const mesh = new InstancedMesh(shape, materials.flock, count)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    return mesh
  }
  const bodies = makePart(bodyShape(), FLOCK.length)
  const heads = makePart(headShape(), FLOCK.length)
  const legs = makePart(legShape(), FLOCK.length * 4)
  const group = new Group()
  group.add(bodies, heads, legs)

  let flock = FLOCK
  let spots: Vector3[] = []
  let slopes: number[] = []
  /** Puts every sheep somewhere else. There must be as many as before. */
  function moveTo(places: Sheep[]) {
    flock = places
    spots = flock.map(({ x, z }) => onGround(x, z))
    // Only a walking sheep leans with the hill. The others stand where it is nearly flat.
    slopes = flock.map(({ x, z, turn, walked }) => {
      if (walked === undefined) return 0
      const [ahead, side] = [Math.cos(turn) * HALF_LENGTH, Math.sin(turn) * HALF_LENGTH]
      return Math.atan2(heightAt(x - side, z - ahead) - heightAt(x + side, z + ahead), 2 * HALF_LENGTH)
    })
  }
  moveTo(FLOCK)
  const grazing = FLOCK.map(() => 1)
  const place = (at: Point, turn: Point, scale: Point = [1, 1, 1], order: EulerOrder = 'XYZ') =>
    new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...turn, order)),
      new Vector3(...scale),
    )

  function update(now: number, mood: SheepMood) {
    flock.forEach(({ x, z, turn, size, pace = 0, walked = 0, nap = 0 }, i) => {
      const fright = mood.fright(i)
      const walking = smooth(0.05, 0.6, pace)
      const wantsGrass = !mood.alert && !nap && walking < 0.5 && Math.sin(now * 0.23 + i * 2.2) > -0.35
      grazing[i] += (Number(wantsGrass) - grazing[i]) * 0.06

      // Faster means longer steps, and a bounce.
      const stride = walked * lerp(9, 5.2, clamp(pace / 3.5)) / size
      const bounce = walking * Math.abs(Math.sin(stride)) * lerp(0.02, 0.13, clamp(pace / 3.5)) * size
      const hop = fright * Math.abs(Math.sin(now * 11 + i)) * 0.22 + bounce
      const breath = 1 + Math.sin(now * 2 + i) * 0.012 * (1 + nap * 2)
      const lookAway = Math.sin(now * 0.13 + i * 1.7) * 0.25 * (1 - walking)
      const roll = Math.sin(now * 11 + i) * 0.05 * fright + Math.sin(now * 1.6) * 0.07 * nap
      const body = place(
        [x, spots[i].y + hop, z],
        [slopes[i] + Math.cos(stride * 2) * 0.05 * walking, turn + lookAway, roll],
        [size, size * breath, size],
        'YXZ',
      )
      bodies.setMatrixAt(i, body)

      const nod = nap * (0.72 + Math.sin(now * 1.6) * 0.14)
      const down = Math.max(grazing[i] * (1 - nap), nod)
      const chew = Math.sin(now * 9 + i) * 0.03 * (1 - nap)
      const lookRound = (1 - down) * (1 - walking) * Math.sin(now * 0.7 + i * 3) * 0.55
      const head = place([0, 0.74 - down * 0.36, 0.5 + down * 0.04], [0.1 + down * 0.86 + chew, lookRound, 0])
      heads.setMatrixAt(i, head.premultiply(body))

      for (let leg = 0; leg < 4; leg++) {
        const other = leg % 3 ? Math.PI : 0
        const step = Math.sin(now * 13 + other) * 0.6 * fright + Math.sin(stride + other) * 0.55 * walking
        const hip = place([leg % 2 ? 0.17 : -0.17, 0.33, leg < 2 ? 0.27 : -0.3], [step, 0, 0])
        legs.setMatrixAt(i * 4 + leg, hip.premultiply(body))
      }
    })
    for (const mesh of [bodies, heads, legs]) mesh.instanceMatrix.needsUpdate = true
  }
  return { group, moveTo, update }
}
