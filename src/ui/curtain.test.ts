import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { FLOWER_OPENS_MS, LONGEST_WAIT_MS, watchFirstFrames } from './curtain'

const now = vi.spyOn(performance, 'now')
beforeEach(() => void now.mockReturnValue(FLOWER_OPENS_MS + 1))
afterEach(() => now.mockReset())

const framesUntilOpen = (isReady: (frame: number) => boolean, most = 50) => {
  let isOpen = false
  const watch = watchFirstFrames(() => (isOpen = true))
  for (let frame = 1; frame <= most; frame++) {
    watch(isReady(frame))
    if (isOpen) return frame
  }
}

test('the curtain opens when the people were drawn a few times, not before', () => {
  expect(framesUntilOpen((frame) => frame > 10)).toBe(14)
  expect(framesUntilOpen(() => false)).toBeUndefined()
})

test('with a slow network it opens without the people, and nobody waits for ever', () => {
  now.mockReturnValue(LONGEST_WAIT_MS + 60_000)
  expect(framesUntilOpen(() => false)).toBe(4) // the village itself is drawn first
})

test('a fast phone lets the marigold open first', () => {
  now.mockReturnValue(FLOWER_OPENS_MS - 100)
  expect(framesUntilOpen(() => true)).toBeUndefined()
})
