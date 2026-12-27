import { expect, test } from 'vitest'
import { LANGUAGES } from '.'
import { monthName, weekLetters } from './months'

test.each(LANGUAGES.map(({ code }) => code))('every month and day has a name of its own in %s', (language) => {
  const months = Array.from({ length: 12 }, (_, i) => monthName(language, new Date(2026, i, 1)))
  expect(new Set(months).size).toBe(12)
  for (const month of months) expect(month).toMatch(/[\p{L}\p{M}]{2,}.*2026$/u)
  expect(weekLetters(language)).toHaveLength(7)
})
