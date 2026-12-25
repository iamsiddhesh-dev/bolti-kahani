import { expect, test } from 'vitest'
import { dailyBudget } from './budget.ts'

const ONE_MINUTE = 60 * 16_000 * 2

test('speech stops when the day is used up, and comes back the next day', () => {
  let now = Date.UTC(2026, 11, 26, 23, 59)
  const budget = dailyBudget(2, () => now)
  budget.spend(ONE_MINUTE)
  expect(budget.isSpent()).toBe(false)
  budget.spend(ONE_MINUTE)
  expect(budget.isSpent()).toBe(true)
  now = Date.UTC(2026, 11, 27, 0, 0)
  expect(budget.isSpent()).toBe(false)
})
