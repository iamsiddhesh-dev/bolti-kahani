import { seededRandom } from '../math'

// Changing a seed, or the order things are built in, changes how the village looks.
export const landRandom = seededRandom(5)
export const propRandom = seededRandom(21)
