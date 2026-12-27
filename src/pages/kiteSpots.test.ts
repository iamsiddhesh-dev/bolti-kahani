import { expect, test } from 'vitest'
import { inRows, inTwoRows } from './kiteSpots'

const COUNTS = [6, 7, 8, 9, 10]
const places = (spots: { x: number; y: number }[]) => new Set(spots.map(({ x, y }) => `${x} ${y}`)).size

test.each(COUNTS)('%i kites have a place each, and never lie on each other', (count) => {
  for (const spots of [inRows(count), inTwoRows(count)]) {
    expect(places(spots)).toBe(count)
    for (const a of spots) {
      for (const b of spots) if (a !== b) expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) / 2).toBeGreaterThanOrEqual(1)
    }
  }
})

test('the first kite is at the top in the middle, and no row is wider than three', () => {
  for (const count of COUNTS) {
    expect(inRows(count)[0]).toEqual({ x: 1, y: 0 })
    expect(Math.max(...inRows(count).map(({ x }) => x))).toBe(2)
  }
})
