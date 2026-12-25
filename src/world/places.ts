import { onGround } from './ground'
import type { House } from './props/house'

type Placed = { x: number; z: number; turn: number; house: House }

export const HOUSES: Placed[] = [
  {
    x: -13, z: -42, turn: 0.75,
    house: { width: 5.2, depth: 4, height: 2.7, wall: 'wallLime', door: 'doorBlue', roof: 'tile', porch: true },
  },
  {
    x: -14, z: -51, turn: 0.35,
    house: { width: 5.6, depth: 4.2, height: 2.8, wall: 'wallPink', door: 'doorGreen', roof: 'tile' },
  },
  {
    x: -5.5, z: -57.5, turn: 0.08,
    house: { width: 6, depth: 4.4, height: 2.9, wall: 'wallMud', door: 'doorBlue', roof: 'thatch', porch: true },
  },
  {
    x: 3.2, z: -56.5, turn: -0.12,
    house: { width: 5.4, depth: 4.2, height: 3.4, wall: 'wallBlue', door: 'doorRed', roof: 'tile', porch: true },
  },
  {
    x: 9.5, z: -48.5, turn: -0.65,
    house: { width: 5.2, depth: 4, height: 2.7, wall: 'wallYellow', door: 'doorGreen', roof: 'tile' },
  },
  {
    x: -23, z: -46, turn: 0.6,
    house: { width: 4.6, depth: 3.8, height: 2.4, wall: 'wallMud', door: 'doorRed', roof: 'thatch' },
  },
  {
    x: 13, z: -58, turn: -0.35,
    house: { width: 5, depth: 4, height: 2.6, wall: 'wallMud', door: 'doorBlue', roof: 'thatch' },
  },
  {
    x: -14, z: -61.5, turn: 0.2,
    house: { width: 5.4, depth: 4, height: 2.8, wall: 'wallYellow', door: 'doorBlue', roof: 'tile' },
  },
  {
    x: 0, z: -67, turn: 0,
    house: { width: 5.2, depth: 4, height: 2.8, wall: 'wallLime', door: 'doorRed', roof: 'tile' },
  },
]
export const CHIMNEYS = [HOUSES[2], HOUSES[1], HOUSES[4]]

export const HILL_TREE = { x: 8.6, z: -1.2 }
export const SQUARE_TREE = { x: -6.5, z: -48.5 }
/** The edge of the dark wood, where the real wolf watches. */
export const WOLF_SPOT = { x: -14.1, z: -8.3 }
/** The bush on the hill, behind the boy, that the wolf walks out of. */
export const WOLF_BUSH = { x: -3.7, z: 1.9 }
/** Where the boy stands to shout. */
export const BOY_SPOT = onGround(0, -1.2)
