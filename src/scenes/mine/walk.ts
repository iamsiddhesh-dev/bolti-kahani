import { clamp, lerp } from '../../math'
import { T } from './timeline'

/** He walks along the bank, to the village. */
const FROM = { x: 20.2, z: -46.7 }
const TO = { x: 14.6, z: -49.4 }
export const HOMEWARD = Math.atan2(TO.x - FROM.x, TO.z - FROM.z)
export function walkAt(t: number) {
  const k = clamp((t - T.home) / (T.end - T.home))
  return { x: lerp(FROM.x, TO.x, k), z: lerp(FROM.z, TO.z, k) }
}
