import { Vector3 } from 'three'
import { Sign } from '../cast/sign'
import { clamp, lerp, smooth } from '../math'
import { BOY_SPOT } from '../world/places'

type Word = [text: string, color: string]
/** Where each word ends, and how far apart they fly. */
type Flight = { to: [Vector3, Vector3]; seconds: number; size: number; rise: number; apart: number }

const TO_VILLAGE: Flight = {
  to: [new Vector3(-2.5, 4.6, -41), new Vector3(-0.1, 5.9, -41)],
  seconds: 1.9,
  size: 2.5,
  rise: 2.4,
  apart: 1,
}

/** Two shouted words fly from the boy to the village, or somewhere closer, growing as they go. */
export function makeFlyingWords(
  first: Word,
  second: Word,
  { start, gone, flight = TO_VILLAGE }: { start: number; gone: number; flight?: Flight },
) {
  const words = [first, second].map(([text, color]) => new Sign(text, color, 150))
  const from = new Vector3(BOY_SPOT.x, BOY_SPOT.y + 1.25, BOY_SPOT.z - 0.3)
  const position = new Vector3()
  const { to, seconds, size, rise } = flight

  const update = (t: number) =>
    words.forEach((word, i) => {
      const k = (t - start - i * 0.34) / seconds
      if (k <= 0 || t > gone) return word.hide()
      const flown = clamp(k)
      const apart = Math.min(1, flown * 9) * flight.apart
      position.copy(to[i]).sub(from).multiplyScalar(flown * flown).add(from)
      position.x += (i ? -0.6 : 0.55) * apart
      position.y += Math.sin(flown * Math.PI) * rise + apart * (0.12 + i * 0.35)
      word.show(position, lerp(0.42, size, flown) * Math.min(1, k * 14), 1 - smooth(0.85, 1.05, k))
    })
  return { sprites: words.map((word) => word.sprite), update }
}
