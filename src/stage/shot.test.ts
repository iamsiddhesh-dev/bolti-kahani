import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { fitScreen, settle } from './shot'

test('on a laptop the picture gets smaller in the turn of the child, and only then', () => {
  expect(fitScreen(0.12, 1280, 597).size).toBeCloseTo(0.69)
  expect(fitScreen(0.12, 1920, 1080).size).toBe(1)
  expect(fitScreen(0.04, 1280, 597).size).toBe(1)
})

test('on a phone held sideways heads stay below the garland in the turn of the child', () => {
  const { size, raise } = fitScreen(0.12, 844, 390)
  expect(size).toBeCloseTo(0.67)
  // A head that would be near the top edge.
  expect(0.5 - (0.5 - 0.2) * size - raise).toBeGreaterThan(56 / 390)
  expect(fitScreen(0.04, 844, 390)).toEqual({ size: 1, raise: 0.04 })
})

test('upright phones keep their picture, and so does Home', () => {
  expect(fitScreen(0.12, 390, 844)).toEqual({ size: 1, raise: 0.12 })
  expect(fitScreen(-0.05, 1280, 597)).toEqual({ size: 1, raise: -0.05 })
})

test('the fit goes softly while the camera glides, and at once after a cut', () => {
  const here = new Vector3(1, 1, 1)
  settle({ size: 1, raise: 0 }, here, 1)
  expect(settle({ size: 0.7, raise: 0.1 }, here, 1.016).size).toBeGreaterThan(0.95)
  expect(settle({ size: 0.7, raise: 0.1 }, new Vector3(9, 1, 1), 1.032).size).toBeCloseTo(0.7)
})
