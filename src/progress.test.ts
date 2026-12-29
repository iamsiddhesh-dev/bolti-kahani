import { beforeEach, expect, test } from 'vitest'
import { dayName, finishPractice, finishStory, garlandOf, garlandToday, longestGarland, openFlower, rememberSaid, useProgress } from './progress'

beforeEach(() => useProgress.setState({ days: [], stories: {}, said: [] }))

test('one flower a day, however often they play', () => {
  expect(finishStory('wolf', '2026-12-27')).toBe(true)
  expect(finishStory('wolf', '2026-12-27')).toBe(false)
  expect(finishStory('wolf', '2026-12-28')).toBe(true)
  const { days, stories } = useProgress.getState()
  expect(days).toEqual(['2026-12-27', '2026-12-28'])
  expect(stories).toEqual({ wolf: 3 })
})

test('a practice opens the flower of the day too, but never a second one', () => {
  expect(openFlower('2026-12-27')).toBe(true)
  expect(finishStory('wolf', '2026-12-27')).toBe(false)
  expect(openFlower('2026-12-27')).toBe(false)
  expect(useProgress.getState().days).toEqual(['2026-12-27'])
})

test('the garland holds on through one missed day, and falls after two, also over a new year', () => {
  const days = ['2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01']
  expect(garlandOf(days, '2027-01-01')).toEqual(days)
  expect(garlandOf(days, '2027-01-02')).toEqual(days) // not played yet today
  expect(garlandOf(days, '2027-01-03')).toEqual(days) // one missed
  expect(garlandOf(days, '2027-01-04')).toEqual([]) // two missed
  expect(garlandOf(['2026-12-20', ...days], '2027-01-01')).toEqual(days)
})

test('it says how the garland is today', () => {
  const days = ['2026-12-27']
  expect(garlandToday([], '2026-12-27')).toBe('none')
  expect(garlandToday(days, '2026-12-27')).toBe('done')
  expect(garlandToday(days, '2026-12-28')).toBe('waiting')
  expect(garlandToday(days, '2026-12-29')).toBe('falling')
  expect(garlandToday(days, '2026-12-30')).toBe('fallen')
})

test('the longest garland is remembered after it falls', () => {
  expect(longestGarland([])).toBe(0)
  expect(longestGarland(['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-10', '2026-12-11'])).toBe(3)
})

test('late in the evening it is still today', () => {
  expect(dayName(new Date(2026, 11, 27, 23, 59))).toBe('2026-12-27')
})

test('a line is kept once, the newest last', () => {
  for (const line of ['Come here!', 'Help! Help!', 'Come here!']) rememberSaid(line)
  expect(useProgress.getState().said).toEqual(['Help! Help!', 'Come here!'])
})

test('it knows if the practice was done today. A story is no practice', () => {
  useProgress.setState({ practised: undefined })
  finishStory('wolf', '2026-12-27')
  expect(useProgress.getState().practised).toBeUndefined()
  expect(finishPractice('2026-12-27')).toBe(false)
  expect(useProgress.getState().practised).toBe('2026-12-27')
  expect(finishPractice('2026-12-28')).toBe(true)
  expect(useProgress.getState().days).toEqual(['2026-12-27', '2026-12-28'])
})
