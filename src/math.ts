export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
export const lerp = (from: number, to: number, k: number) => from + (to - from) * k
export const easeInOut = (k: number) => k * k * (3 - 2 * k)
export const easeOut = (k: number) => 1 - (1 - k) ** 3

/** 0 before `from`, 1 after `to`, and a soft S curve between. */
export const smooth = (from: number, to: number, x: number) => easeInOut(clamp((x - from) / (to - from)))

/** Random numbers that come out the same every time, so the village never changes. */
export function seededRandom(seed: number) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { next, between: (low: number, high: number) => low + (high - low) * next() }
}

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** Smooth random bumps from 0 to 1. */
export function noise(x: number, y: number) {
  const left = Math.floor(x)
  const top = Math.floor(y)
  const u = easeInOut(x - left)
  const v = easeInOut(y - top)
  const a = hash(left, top)
  const b = hash(left + 1, top)
  const c = hash(left, top + 1)
  const d = hash(left + 1, top + 1)
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v
}

/** Three sizes of noise added up: big shapes with small detail on top. */
export const layeredNoise = (x: number, y: number) =>
  noise(x, y) * 0.6 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + noise(x * 4.3, y * 4.3) * 0.12
