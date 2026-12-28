import { beforeEach, expect, test } from 'vitest'
import { finishStory, forgetPlace, rememberPlace, useProgress } from './progress'
import { firstScene, scenesOf, storyOf, storyWith } from './scenes'
import { firstWords } from './scenes/scene'
import { sceneLeft, sceneToPlay, storyFor, type StoryId } from './story'

beforeEach(() => useProgress.setState({ days: [], stories: {}, last: undefined, left: undefined, picked: undefined, said: [] }))
const next = () => storyFor(useProgress.getState())
const leftOn = (day: string) => sceneLeft(useProgress.getState(), day)

test('the wolf comes first. After a story the other one is there at once, also on the same day', () => {
  expect(next()).toBe('wolf')
  expect(finishStory('wolf', '2026-12-28')).toBe(true)
  expect(next()).toBe('woodcutter')
  expect(finishStory('woodcutter', '2026-12-28')).toBe(false)
  expect(next()).toBe('wolf')
  finishStory('wolf', '2026-12-28')
  expect(next()).toBe('woodcutter')
  expect(useProgress.getState().days).toEqual(['2026-12-28']) // one flower
  expect(finishStory('woodcutter', '2026-12-29')).toBe(true)
})

test('a child who played before there were two stories gets the woodcutter', () => {
  useProgress.setState({ days: ['2026-12-27'], stories: { wolf: 2 } })
  expect(next()).toBe('woodcutter')
})

test('any story opens at any time, on its kite', () => {
  useProgress.setState({ picked: 'woodcutter' })
  expect(sceneToPlay()).toBe('fell')
  useProgress.setState({ picked: 'wolf' })
  expect(sceneToPlay()).toBe('morning')
})

test('the story they left stays where it was while they look at the other kite', () => {
  rememberPlace('gold')
  expect(next()).toBe('woodcutter')
  useProgress.setState({ picked: 'wolf' })
  expect(sceneToPlay()).toBe('morning')
  useProgress.setState({ picked: 'woodcutter' })
  expect(sceneToPlay()).toBe('gold')
})

const PLACES = (['wolf', 'woodcutter'] as StoryId[]).flatMap((story) => scenesOf(story).map((scene) => ({ story, scene })))

test.each(PLACES)('they leave $story in "$scene" and come back to the start of it, but not on a new day', ({ story, scene }) => {
  if (story === 'woodcutter') finishStory('wolf', '2026-12-28')
  rememberPlace(scene, '2026-12-28')
  // The first scene is the beginning, so there is nothing to start again.
  expect(leftOn('2026-12-28')).toBe(scene === firstScene(story) ? undefined : scene)
  expect(leftOn('2026-12-29')).toBeUndefined()
})

test('the big button goes on where they left, until they start again or finish the story', () => {
  rememberPlace('truth')
  expect(sceneToPlay()).toBe('truth')
  forgetPlace()
  expect(sceneToPlay()).toBe('morning')
  rememberPlace('doubt')
  finishStory('wolf')
  expect(sceneToPlay()).toBe('fell')
  expect(useProgress.getState().left).toBeUndefined()
})

test('only the scene and the day are kept', () => {
  rememberPlace('tell', '2026-12-28')
  expect(useProgress.getState().left).toEqual({ screen: 'tell', day: '2026-12-28' })
})

test('each story has its own first scene', () => {
  expect(storyWith(firstScene('wolf'))).toBe('wolf')
  expect(storyWith(firstScene('woodcutter'))).toBe('woodcutter')
  expect(storyWith('home')).toBeUndefined()
})

test.each(PLACES)('the game can open at "$scene" with its first words ready', ({ scene }) => {
  const story = storyOf(scene)!
  const beats = Array.from({ length: Math.ceil(story.times.end * 10) }, (_, i) => story.beatAt(i / 10))
  expect(firstWords(story)).toBe(story.captions[beats.find((beat) => story.captions[beat])!])
})
