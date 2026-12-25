import type { Role } from '../look'
import type { Builder } from './builder'
import { distanceToPath, heightAt, POND } from './ground'
import { HILL_TREE, HOUSES, SQUARE_TREE, WOLF_SPOT } from './places'
import { house } from './props/house'
import { banyan, bush, neem, palm, pine, type PlantBuilders } from './props/plants'
import { cart, charpai, clothesline, fence, handPump, haystack, pots, rock, well } from './props/things'
import { landRandom } from './random'

const { next: random, between } = landRandom
const anyTurn = () => between(0, 6)

type Spot = [x: number, z: number, size: number]
const NEEMS: Spot[] = [
  [-17, -56, 1.1], [17, -47.5, 1.05], [-27, -41, 1.2], [6.5, -62, 1.3], [-9, -65, 1.2], [15, -31, 1.1],
  [-12.5, -22, 1], [16.5, -17, 1.15], [-20, -26, 1], [27, -20, 1.2], [-6, 14, 1.2], [13, 13, 1.3],
  [-15, 9, 1.1], [2, 22, 1.3], [20, 3, 1.15],
]
const PALMS: Spot[] = [
  [-20, -57, 1.1], [8.4, -53, 1.15], [18.5, -52, 1], [-9.6, -39.2, 1.05], [12.7, -36, 1], [26.5, -38, 1.2],
  [13.8, -46.8, 0.9], [-3, -63, 1.2], [25.4, -43.5, 1],
]
const PINES_BEHIND_WOLF: Spot[] = [[-18.6, -12.6, 1.2], [-18.4, -4.6, 1.35], [-19.6, -8.4, 1.5]]
const ROCKS: Spot[] = [
  [-6.7, 3.6, 0.8], [-7.6, 4.2, 0.55], [3.2, -4.6, 0.55], [-7.5, -9.5, 0.9], [7.5, -9.2, 1], [-16.8, -10.6, 1.5],
  [5.6, -20.5, 0.8], [12.6, -26, 1.1], [1, -33.5, 0.7],
]
const FLOWERS: (Role | undefined)[] = ['marigold', 'pinkCloth', undefined, 'mustard']

const isOpenGround = (x: number, z: number) =>
  HOUSES.every((placed) => Math.hypot(placed.x - x, placed.z - z) > 4.6) &&
  distanceToPath(x, z) > 2.4 &&
  Math.hypot(x - POND.x, z - POND.z) > POND.radius + 1.5

/** A random spot in a ring around a point. */
function ring(centerZ: number, near: number, far: number) {
  const angle = random() * 6.28
  const out = between(near, far)
  return { x: Math.cos(angle) * out, z: Math.sin(angle) * out + centerZ }
}

export function village(solid: Builder, leaf: Builder) {
  const plants: PlantBuilders = { solid, leaf }

  /** Builds something standing on the ground at x, z. `sink` hides its bottom edge on a slope. */
  const put = (x: number, z: number, turn: number, size: number, build: () => void, sink = 0) => {
    for (const builder of [solid, leaf]) builder.push([x, heightAt(x, z) - sink, z], turn, size)
    build()
    for (const builder of [solid, leaf]) builder.pop()
  }

  for (const placed of HOUSES) put(placed.x, placed.z, placed.turn, 1, () => house(solid, placed.house), 0.12)
  put(SQUARE_TREE.x, SQUARE_TREE.z, 0, 0.82, () => banyan(plants, { seat: true, looseLeaves: 14 }), 0.05)
  put(HILL_TREE.x, HILL_TREE.z, 0.5, 1.12, () => banyan(plants, { looseLeaves: 60 }), 0.1)

  put(2.2, -48.6, 0.3, 1, () => well(solid))
  put(-8.6, -42.6, -0.5, 1, () => charpai(solid))
  put(5.2, -44.2, -0.9, 1, () => cart(solid))
  put(6.7, -51.8, 0, 1, () => pots(solid))
  put(-9.9, -46.2, 0.6, 1, () => pots(solid))
  put(0.6, -52.8, 0.4, 0.9, () => pots(solid))
  put(-17.5, -44, 0, 1.1, () => haystack(solid))
  put(13.6, -51.5, 0, 1.2, () => haystack(solid))
  put(15.6, -50, 0, 0.9, () => haystack(solid))
  put(-0.8, -50.4, 0.2, 1, () => handPump(solid))
  put(-10.4, -54.2, 0.25, 1, () => clothesline(solid))
  put(13, -44.4, -0.9, 0.95, () => clothesline(solid, 4.4))
  put(-19.5, -40, 0.9, 1, () => fence(solid, 6))
  put(9, -39.4, -0.4, 1, () => fence(solid, 6))
  put(-6, -38.6, 0.15, 1, () => fence(solid, 5))

  for (const [x, z, size] of NEEMS) {
    put(x, z, anyTurn(), size, () => neem(plants, random() < 0.4 ? 'leafDeep' : 'leaf'), 0.1)
  }
  for (const [x, z, size] of PALMS) put(x, z, anyTurn(), size, () => palm(plants))

  // The dark wood, with a gap for the wolf.
  for (let i = 0; i < 26; i++) {
    const x = -21.5 - random() * 17
    const z = -20 + random() * 27
    if (Math.hypot(x - WOLF_SPOT.x, z - WOLF_SPOT.z) > 4) {
      put(x, z, anyTurn(), between(1, 1.65), () => pine(plants), 0.1)
    }
  }
  for (const [x, z, size] of PINES_BEHIND_WOLF) put(x, z, 0, size, () => pine(plants), 0.1)

  // Simple trees on the rim, too far away to see well.
  for (let i = 0; i < 70; i++) {
    const { x, z } = ring(-34, 52, 84)
    if (z >= 40) continue
    const turn = anyTurn()
    const size = between(1.1, 1.9)
    if (i % 3) put(x, z, turn, size, () => neem(plants, i % 2 ? 'leafDeep' : 'leaf', 0), 0.2)
    else put(x, z, turn, size * 1.3, () => pine(plants, 0), 0.2)
  }

  for (let i = 0; i < 46; i++) {
    const { x, z } = ring(-20, 5, 44)
    if (isOpenGround(x, z) && Math.hypot(x, z) > 6) {
      put(x, z, anyTurn(), between(0.6, 1.15), () => bush(plants, FLOWERS[i % 4]))
    }
  }
  put(-16.2, -7.2, 0.4, 1.35, () => bush(plants))
  put(-13.9, -10.2, 0.9, 1.1, () => bush(plants))

  const boysSeat = () => solid.blob([0, 0.12, 0], [0.42, 0.27, 0.36], 'rock', { rough: 0.1, shade: [0.65, 1.12] })
  put(0.02, -0.62, 0.7, 1, boysSeat)
  for (const [x, z, size] of ROCKS) put(x, z, anyTurn(), 1, () => rock(solid, size))
  for (let i = 0; i < 46; i++) {
    const { x, z } = ring(-24, 8, 60)
    if (isOpenGround(x, z)) put(x, z, anyTurn(), 1, () => rock(solid, between(0.2, 0.7)))
  }
}
