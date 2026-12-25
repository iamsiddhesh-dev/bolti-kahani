import { Vector3 } from 'three'
import { Sign } from '../cast/sign'
import { clamp, lerp, smooth } from '../math'
import { BOY_SPOT } from '../world/places'

type Word = [text: string, color: string]

/** Two shouted words fly from the boy to the village, growing as they go. */
export function makeFlyingWords(first: Word, second: Word, { start, gone }: { start: number; gone: number }) {
  const words = [first, second].map(([text, color]) => new Sign(text, color, 150))
  const from = new Vector3(BOY_SPOT.x, BOY_SPOT.y + 1.25, BOY_SPOT.z - 0.3)
  const position = new Vector3()

  const update = (t: number) =>
    words.forEach((word, i) => {
      const k = (t - start - i * 0.34) / 1.9
      if (k <= 0 || t > gone) return word.hide()
      const flown = clamp(k)
      const apart = Math.min(1, flown * 9)
      position.set(-2.5 + i * 2.4, 4.6 + i * 1.3, -41).sub(from).multiplyScalar(flown * flown).add(from)
      position.x += (i ? -0.6 : 0.55) * apart
      position.y += Math.sin(flown * Math.PI) * 2.4 + apart * (0.12 + i * 0.35)
      word.show(position, lerp(0.42, 2.5, flown) * Math.min(1, k * 14), 1 - smooth(0.85, 1.05, k))
    })
  return { sprites: words.map((word) => word.sprite), update }
}
