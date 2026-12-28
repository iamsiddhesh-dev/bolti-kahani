import { expect, test } from 'vitest'
import { awayFrom, placeOf, placesOn } from './places'

const SIZES = [[320, 568], [360, 640], [390, 844], [412, 915], [768, 1024], [844, 390], [1280, 597], [1366, 768], [1920, 1080]]

test.each(SIZES)('on %i x %i the kite in front is whole and the next one can be seen', (width, height) => {
  const places = placesOn(width, height)
  const { kite, front } = places
  expect(front.x - kite / 2).toBeGreaterThan(0)
  expect(front.x + kite / 2).toBeLessThan(width)
  expect(front.y - kite / 2).toBeGreaterThan(0)
  expect(front.y + kite / 2).toBeLessThan(height)
  const next = placeOf(1, places)
  expect(next.x - (kite * next.size) / 2).toBeLessThan(width - 20)
  expect(next.x).toBeGreaterThan(front.x)
})

test.each(SIZES)('on %i x %i the tail goes to the left and down, away from the boy', (width, height) => {
  const { way, length } = placesOn(width, height).tail
  expect(way.x).toBeLessThan(0)
  expect(way.y).toBeGreaterThan(0)
  expect(length).toBeGreaterThan(100)
})

test('the kite in front stands in the middle, but on a phone held sideways the buttons are on its left', () => {
  for (const [width, height] of SIZES) expect(placesOn(width, height).front.x / width).toBeCloseTo(height > 480 ? 0.5 : 0.375)
})

test('a kite slides without a jump from its waiting place to the front and away', () => {
  const places = placesOn(390, 844)
  for (const edge of [0, 1]) {
    const [before, after] = [placeOf(edge - 0.001, places), placeOf(edge + 0.001, places)]
    expect(Math.hypot(before.x - after.x, before.y - after.y)).toBeLessThan(2)
    expect(Math.abs(before.size - after.size)).toBeLessThan(0.01)
  }
})

test('the kites go round in a ring', () => {
  expect(awayFrom(0, 0, 2)).toBe(0)
  expect(awayFrom(0, 1, 2)).toBe(1)
  expect(awayFrom(1, 0, 2)).toBe(1)
  expect(awayFrom(0.5, 0, 2)).toBe(-0.5)
})
