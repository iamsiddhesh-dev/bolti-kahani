export type Spot = { x: number; y: number }
export const clamp = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value))
export const mix = (from: number, to: number, k: number) => from + (to - from) * k
/** Slow at both ends. */
export const ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2)
/** Where `at` is between two moments, 0 to 1. */
export const between = (at: number, from: number, to: number) => clamp((at - from) / (to - from), 0, 1)
