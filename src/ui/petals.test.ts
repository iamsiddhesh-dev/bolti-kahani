import { expect, test } from 'vitest'
import { flowerAt, LANDS_MS, RESTS_MS } from './petals'

/** From one flower of the garland to the next, in pixels. */
const APART = 31
const SCREENS = { phone: 680, laptop: 415 }
/** How much bigger the flower of the mic is. */
const SIZE = 3.67

const ways = Object.entries(SCREENS).flatMap(([screen, down]) =>
  [5, 6].flatMap((count) =>
    Array.from({ length: count }, (_, i) => [screen, i + 1, count, { x: ((count - 1) / 2 - i) * APART, y: down }] as const),
  ),
)
const MOMENTS = Array.from({ length: LANDS_MS / 10 + 1 }, (_, i) => i * 10)

test.each(ways)('%s: the flower swings from the mic to bud %d of %d', (_screen, _place, _count, mic) => {
  const way = MOMENTS.map((ms) => flowerAt(ms, mic, SIZE))
  expect(way[0]).toEqual({ ...mic, scale: SIZE })
  const { x, y } = way.at(-1)!
  expect([x, y]).toEqual([expect.closeTo(0), expect.closeTo(0)])

  const side = Math.sign(mic.x) || 1
  for (let i = 1; i < way.length; i++) {
    expect(way[i].y).toBeLessThanOrEqual(way[i - 1].y + 0.001) // always up
    expect(way[i].x * side).toBeGreaterThanOrEqual(-0.001) // never past its bud
  }
  // It is a bow that can be seen, and still nearly straight.
  const out = Math.max(...way.map((spot) => Math.abs(spot.x - (mic.x * spot.y) / mic.y)))
  expect(out / mic.y).toBeGreaterThan(0.07)
  expect(out / mic.y).toBeLessThan(0.13)
})

test('it opens over the mic, gets smaller all the way, and opens again in its bud', () => {
  const sizeAt = (ms: number) => flowerAt(ms, { x: 60, y: 680 }, SIZE).scale
  const all = Array.from({ length: RESTS_MS / 10 + 1 }, (_, i) => sizeAt(i * 10))
  const biggest = all.indexOf(Math.max(...all))
  const smallest = all.indexOf(Math.min(...all))
  expect(biggest * 10).toBeLessThan(300)
  expect(Math.abs(smallest * 10 - LANDS_MS)).toBeLessThan(80)
  for (let i = biggest + 1; i <= smallest; i++) expect(all[i]).toBeLessThanOrEqual(all[i - 1])
  expect(all[smallest]).toBeLessThan(0.75) // so there is something left to open
  expect(Math.max(...all.slice(smallest))).toBeGreaterThan(1.05)
  expect(all.at(-1)).toBeCloseTo(1, 2)
})

test('nothing jumps: not when it leaves, and not when it lands', () => {
  const FRAME = 1000 / 60
  const at = (frame: number) => flowerAt(frame * FRAME, { x: 60, y: 680 }, SIZE)
  for (let i = 1; i * FRAME < RESTS_MS; i++) {
    const [before, now, after] = [at(i - 1), at(i), at(i + 1)]
    // From one picture to the next the speed changes only a little.
    expect(Math.abs(after.y - 2 * now.y + before.y)).toBeLessThan(4)
    expect(Math.abs(after.x - 2 * now.x + before.x)).toBeLessThan(2)
    expect(Math.abs(after.scale - 2 * now.scale + before.scale)).toBeLessThan(0.04)
  }
})
