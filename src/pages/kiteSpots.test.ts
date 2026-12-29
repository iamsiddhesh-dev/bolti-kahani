import { readFileSync } from 'node:fs'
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

test('the first three stand at the top from the left, and no row is wider than three', () => {
  for (const count of COUNTS) {
    expect(inRows(count).slice(0, 3)).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }])
    expect(Math.max(...inRows(count).map(({ x }) => x))).toBe(2)
  }
})

// Two animations on the same property cut each other off. `sway` has transform, and once the kites didn't fly at all because of it.
test.each(['fly-in', 'fly-off', 'lift-off'])('%s leaves transform to the sway of the kites', (flight) => {
  const css = readFileSync('src/pages/language.css', 'utf8')
  const frames = css.split(`@keyframes ${flight} {`)[1].split('\n}')[0]
  expect(frames).toContain('translate:')
  expect(frames).not.toContain('transform')
})
