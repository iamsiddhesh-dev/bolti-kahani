import { expect, test } from 'vitest'
import { onItsWay } from './petals'

/** From one flower of the garland to the next, in pixels. */
const APART = 31
const SCREENS = { phone: 620, laptop: 430 }

const ways = Object.entries(SCREENS).flatMap(([screen, up]) =>
  [5, 6].flatMap((count) =>
    Array.from({ length: count }, (_, i) => [screen, i + 1, count, { x: (i - (count - 1) / 2) * APART, y: -up }] as const),
  ),
)

test.each(ways)('%s: the flower flies straight to place %d of %d', (_screen, _place, _count, way) => {
  const spots = Array.from({ length: 101 }, (_, i) => onItsWay(i / 100, way))
  expect(spots[0].x).toBeCloseTo(0)
  expect(spots[0].y).toBeCloseTo(0)
  expect(spots[100]).toEqual(way)
  for (let i = 1; i < spots.length; i++) {
    expect((spots[i].x - spots[i - 1].x) * Math.sign(way.x)).toBeGreaterThanOrEqual(0) // never back
    expect(Math.abs(spots[i].x)).toBeLessThanOrEqual(Math.abs(way.x)) // never past its place
    expect(spots[i].y).toBeLessThan(spots[i - 1].y)
  }
  // It is a bow and no straight line: half way up it is still nearer to the side where it started.
  expect(Math.abs(spots[50].x / way.x || 0)).toBeLessThan(0.3)
  expect(spots[50].y / way.y).toBeGreaterThan(0.5)
})
