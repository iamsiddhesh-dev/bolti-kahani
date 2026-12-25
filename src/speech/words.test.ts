import { expect, test } from 'vitest'
import { lightUp } from './words'

test('words light up when heard, whatever the case or punctuation', () => {
  expect(lightUp('She flies.', 'she')).toEqual([true, false])
  expect(lightUp('She flies.', 'She, flies!')).toEqual([true, true])
})

test('close words do not count', () => {
  expect(lightUp('She flies.', 'She fries')).toEqual([true, false])
  expect(lightUp('She flies.', 'She likes butterflies')).toEqual([true, false])
})
