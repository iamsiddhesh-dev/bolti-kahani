import { clamp, type Spot } from './numbers'

/** Where the kites and the tail go on this screen. Everything is in pixels. */
export type Places = {
  width: number
  height: number
  /** How big the kite in front is, and its middle. */
  kite: number
  front: Spot
  /** How far to the right the next kite waits, and how much lower. */
  next: Spot
  tail: {
    /** The way it hangs in the wind, one pixel long. */
    way: Spot
    length: number
    /** It stays above this and to the right of this, so it never lies on a button. */
    lowest: number
    leftmost: number
  }
}

/** Anything smaller is a phone, also when it is held sideways. */
const BIG = { width: 700, height: 600 }

/** `card` is the top of the paper under the kite, if there is one. */
export function placesOn(width: number, height: number, card?: number): Places {
  const isWide = width > height
  const isBig = height >= BIG.height && width >= BIG.width
  const isSideways = isWide && !isBig
  const kite = !isWide ? Math.min(width * 0.66, height * 0.385) : isBig ? Math.min(height * 0.45, 420) : height * 0.62
  const top = isSideways ? 22 : isWide ? height * 0.1 : height < 700 ? 74 : Math.min(height * 0.135, 118)
  const front = { x: width * (!isWide ? 0.5 : isBig ? 0.42 : 0.375), y: top + kite / 2 }

  const low = isSideways ? height - 18 : card === undefined ? height - 200 : card - 26
  const across = Math.min(front.x - (isSideways ? 130 : 22), 330)
  const down = clamp(low - (front.y + kite * 0.56), 40, 210)
  const length = Math.hypot(across, down)
  return {
    width, height, kite, front,
    next: { x: isWide ? kite * 0.82 : Math.min(width * 0.4, kite * 0.8), y: kite * (isSideways ? -0.06 : 0.27) },
    tail: {
      way: { x: -across / length, y: down / length },
      length,
      lowest: low + 4,
      leftmost: isSideways ? 126 : Math.max(22, front.x - 400),
    },
  }
}

/** The place of a kite, counted in kites from the front: 0 is in front, 1 waits on the right, -1 has gone to the left. */
export function placeOf(away: number, { width, kite, front, next }: Places): Spot & { size: number } {
  if (away <= 0) return { x: front.x + away * width * 0.95, y: front.y + away * kite * 0.3, size: 1 + away * 0.3 }
  if (away <= 1) return { x: front.x + away * next.x, y: front.y + away * next.y, size: 1 - 0.43 * away }
  return { x: front.x + next.x + (away - 1) * width * 0.6, y: front.y + next.y, size: 0.57 }
}

/** With `count` kites in a ring, how far the one at `i` is from the front. */
export function awayFrom(front: number, i: number, count: number) {
  const away = (((i - front) % count) + count) % count
  return away > count - 1 ? away - count : away
}
