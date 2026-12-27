import { lerp, noise, smooth } from '../math'
import { heightAt, POND } from '../world/ground'

/** How high the water is. */
export const WATER = heightAt(POND.x, POND.z) + 0.54

/** How far out the ground is changed to a proper bank. Beyond it is the land of the first story. */
export const BANK_ENDS = 9.4

const fromMiddle = (x: number, z: number) => Math.hypot(x - POND.x, z - POND.z)

/** The bank is not a perfect circle. */
const uneven = (x: number, z: number) => {
  const angle = Math.atan2(z - POND.z, x - POND.x)
  return (noise(Math.cos(angle) * 2.4 + 9, Math.sin(angle) * 2.4 + 4) - 0.5) * 0.9
}

/** The ground at the pond: under the water, up a low bank, and then the same as the rest of the land. */
export function shoreAt(x: number, z: number) {
  const out = fromMiddle(x, z)
  if (out > BANK_ENDS) return heightAt(x, z)
  const r = out + uneven(x, z)
  const bank = WATER + lerp(-0.75, 0.17, smooth(3.9, 6.5, r)) + 0.05 * smooth(6, 7, r) * noise(x * 1.7, z * 1.7)
  // The land is made of bigger pieces, so stay a little above it.
  const land = heightAt(x, z) + 0.08
  return lerp(Math.max(bank, land), land, smooth(6.6, 8.6, out))
}
