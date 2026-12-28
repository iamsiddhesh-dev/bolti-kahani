import { expect, test } from 'vitest'
import { allLines, canPractise, linesToPractise } from './practiceLines'

const all = allLines().map(({ en }) => en)

test('at most five lines, and the ones said longest ago come first', () => {
  expect(linesToPractise({ said: all }).map(({ en }) => en)).toEqual(all.slice(0, 5))
})

test('a line that is in no story any more is left out', () => {
  expect(linesToPractise({ said: ['Hello, old game!', all[2]] }).map(({ en }) => en)).toEqual([all[2]])
})

test('it is there from the first finished story on, if they said something in it', () => {
  expect(canPractise({ stories: {}, said: all })).toBe(false)
  expect(canPractise({ stories: { wolf: 1 }, said: [] })).toBe(false)
  expect(canPractise({ stories: { wolf: 1 }, said: [all[0]] })).toBe(true)
})
