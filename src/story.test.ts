import { beforeEach, expect, test } from 'vitest'
import { finishStory, useProgress } from './progress'
import { firstScene, storyWith } from './scenes'
import { storyFor } from './story'

beforeEach(() => useProgress.setState({ days: [], stories: {}, last: undefined, said: [] }))
const storyOn = (day: string) => storyFor(useProgress.getState(), day)

test('the wolf comes first. The next day has the woodcutter, and then they take turns', () => {
  expect(storyOn('2026-12-28')).toBe('wolf')
  finishStory('wolf', '2026-12-28')
  expect(storyOn('2026-12-28')).toBe('wolf') // again on the same day
  expect(storyOn('2026-12-29')).toBe('woodcutter')
  finishStory('woodcutter', '2026-12-29')
  expect(storyOn('2026-12-29')).toBe('woodcutter')
  expect(storyOn('2027-01-03')).toBe('wolf')
})

test('the wolf stays until it is finished once', () => {
  expect(storyOn('2026-12-28')).toBe('wolf')
  expect(storyOn('2026-12-29')).toBe('wolf')
})

test('a child who played before there were two stories gets the woodcutter on the next day', () => {
  useProgress.setState({ days: ['2026-12-27'], stories: { wolf: 2 } })
  expect(storyOn('2026-12-27')).toBe('wolf')
  expect(storyOn('2026-12-28')).toBe('woodcutter')
})

test('each story has its own first scene', () => {
  expect(storyWith(firstScene('wolf'))).toBe('wolf')
  expect(storyWith(firstScene('woodcutter'))).toBe('woodcutter')
  expect(storyWith('home')).toBeUndefined()
})
