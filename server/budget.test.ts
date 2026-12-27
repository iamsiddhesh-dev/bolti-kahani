import { expect, test } from 'vitest'
import { dailyBudget, dailyLimit, speedLimit } from './budget.ts'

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

test('one visitor gets at most three quarters of a day, the rest is for others', () => {
  let now = Date.UTC(2026, 11, 26)
  const answers = dailyLimit(100, () => now)
  answers.spend(74, 'school')
  expect(answers.isSpent('school')).toBe(false)
  answers.spend(1, 'school')
  expect(answers.isSpent('school')).toBe(true)
  expect(answers.isSpent('home')).toBe(false)
  answers.spend(25, 'home')
  expect(answers.isSpent('somebody new')).toBe(true)
  now += 24 * 60 * 60 * 1000
  expect(answers.isSpent('school')).toBe(false)
})

test('a visitor who is too fast has to wait, the others do not', () => {
  let now = 0
  const isSlowEnough = speedLimit(3, 60, () => now)
  expect([1, 2, 3, 4].map(() => isSlowEnough('fast'))).toEqual([true, true, true, false])
  expect(isSlowEnough('other')).toBe(true)
  now += 1000
  expect([isSlowEnough('fast'), isSlowEnough('fast')]).toEqual([true, false])
  now += 10 * 60 * 1000
  expect([1, 2, 3, 4].map(() => isSlowEnough('fast'))).toEqual([true, true, true, false])
})

test('visitors who cannot be told apart are not slowed down', () => {
  const isSlowEnough = speedLimit(1, 1)
  expect([1, 2, 3].every(() => isSlowEnough(undefined))).toBe(true)
})
