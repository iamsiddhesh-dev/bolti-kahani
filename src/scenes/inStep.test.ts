import { expect, test, vi } from 'vitest'
import { inStep } from './inStep'

const sound = vi.hoisted(() => ({ playing: undefined as { voice: object; seconds: number; length: number } | undefined }))
vi.mock('../sound', () => ({ voicePlaying: () => sound.playing }))

test('moves follow the length of the voice in this language', () => {
  const told = inStep(10, 6)
  expect(told(9.5)).toBe(-0.5)
  sound.playing = { voice: {}, seconds: 4, length: 9 }
  expect(told(14)).toBeCloseTo((4 * 6) / 9)
  sound.playing = undefined // it is over, and nothing jumps
  expect(told(19)).toBeCloseTo(6)
})

test('the voices before and after it do not count', () => {
  const told = inStep(10, 6)
  sound.playing = { voice: {}, seconds: 5, length: 12 }
  expect(told(10.1)).toBeCloseTo(0.1)
  sound.playing = { voice: {}, seconds: 0, length: 2 }
  expect(told(17)).toBeCloseTo(7)
})
