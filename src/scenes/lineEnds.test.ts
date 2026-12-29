import { expect, test, vi } from 'vitest'
import { useGame } from '../store'
import { SCENES, storyOf, type Screen } from '.'
import { advanceClock, clock, startScene } from './clock'

const said = vi.hoisted(() => [] as string[])
vi.mock('../voices', () => ({
  say: async (name: string) => void said.push(name),
  hush: () => {},
  isTalking: () => false,
}))

const screens = (Object.keys(SCENES) as Screen[]).filter((screen) => storyOf(screen))
const cases = screens.flatMap((screen) => [60, 30, 15, 10].map((perSecond) => [screen, perSecond] as const))

/** The end of the child's turn stops all voices. One that starts in the same frame is never heard. */
test.each(cases)('%s: no voice starts in the frame in which the turn of the child ends, at %d frames a second', (screen, perSecond) => {
  const story = storyOf(screen)!
  startScene(screen)
  // The child may finish the line at any time between two frames.
  for (let late = 0; late < 1; late += 0.1) {
    clock.t = story.times.speak
    useGame.setState({ screen, beat: 'line', said: false, mic: 'hearing' })
    advanceClock(story, late / perSecond)
    useGame.setState({ said: true, mic: 'done' })
    while (useGame.getState().beat === 'line') {
      said.length = 0
      advanceClock(story, 1 / perSecond)
    }
    expect(said).toEqual([])
  }
})
