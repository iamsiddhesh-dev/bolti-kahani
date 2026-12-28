import { clamp, lerp } from '../../math'
import { FAIRY_AT } from '../../pond/scene'
import { T } from './timeline'

/** He walks along the bank, to the village. */
const FROM = { x: 20.2, z: -46.7 }
const TO = { x: 17.7, z: -47.9 }
export const HOMEWARD = Math.atan2(TO.x - FROM.x, TO.z - FROM.z)
export function walkAt(t: number) {
  const k = clamp((t - T.walk) / (T.stop - T.walk))
  return { x: lerp(FROM.x, TO.x, k), z: lerp(FROM.z, TO.z, k) }
}

/** At the end he looks at the child, and the fairy is behind him. */
export const TO_CHILD = Math.atan2(TO.x - FAIRY_AT.x, TO.z - FAIRY_AT.z)
export const LAST = TO
