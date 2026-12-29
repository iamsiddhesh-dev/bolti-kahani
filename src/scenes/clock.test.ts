import { afterEach, expect, test, vi } from 'vitest'
import { NO_TALK, useGame } from '../store'
import { advanceClock, clock, startScene, withVoice } from './clock'
import { SCENES, storyOf, type Screen } from '.'
import type { Story } from './scene'

const { sound } = vi.hoisted(() => ({ sound: { playing: undefined as { voice: object; seconds: number; isOver?: true } | undefined } }))
vi.mock('../sound', async (original) => ({ ...(await original<object>()), voicePlaying: () => sound.playing }))

afterEach(() => {
  sound.playing = undefined
  useGame.setState({ screen: 'home', talk: NO_TALK })
})

test('after real trouble, the phone numbers stay until the story is over', () => {
  startScene('tell')
  expect(useGame.getState().talk.helpline).toBe(false)
  useGame.setState({ talk: { ...NO_TALK, answers: 2, helpline: true } })
  startScene('gold')
  expect(useGame.getState().talk).toEqual({ ...NO_TALK, helpline: true })
  startScene('home')
  startScene('fell')
  expect(useGame.getState().talk.helpline).toBe(false)
})

const TIMES = { line: 9, speak: 10, heard: 11, end: 20 }
const FRAME = 1 / 60
/** One frame of the clock. A voice that plays goes on for as long as the frame really took. */
function frame(t: number, took = FRAME) {
  if (sound.playing) sound.playing.seconds += took
  const dt = Math.min(took, 0.1) // a frozen picture counts as a short one
  return withVoice(t + dt, t, dt, TIMES)
}

test('after a frozen picture the clock runs to where the voice is, and no further', () => {
  sound.playing = { voice: {}, seconds: 0 }
  let t = frame(2)
  t = frame(t, 1.5)
  expect(t).toBeLessThan(2.6) // it doesn't jump
  for (let i = 0; i < 60; i++) t = frame(t)
  expect(t - 2 - sound.playing.seconds).toBeGreaterThan(-0.15)
  expect(t - 2 - sound.playing.seconds).toBeLessThan(0.02)
})

test('the clock waits for a voice that starts slowly', () => {
  sound.playing = { voice: {}, seconds: 0 }
  let t = 2
  for (let i = 0; i < 60; i++) t = withVoice(t + FRAME, t, FRAME, TIMES) // nothing is heard yet
  expect(t).toBeLessThan(2.45)
  for (let i = 0; i < 120; i++) t = frame(t)
  expect(t - 2 - sound.playing.seconds).toBeLessThan(0.12)
})

test('a picture that keeps up is left alone', () => {
  sound.playing = { voice: {}, seconds: 0 }
  let t = 2
  for (let i = 0; i < 60; i++) t = frame(t)
  expect(t).toBeCloseTo(3)
})

test('the voice never takes the clock into the turn of the child, or on from it', () => {
  sound.playing = { voice: {}, seconds: 0 }
  let t = frame(9.5)
  sound.playing.seconds = 5
  for (let i = 0; i < 60 && t < TIMES.speak; i++) t = frame(t)
  expect(t).toBeCloseTo(TIMES.speak)

  sound.playing = { voice: {}, seconds: 0 } // the helper talks while the child's turn is on
  frame(10.5)
  sound.playing.seconds = 5
  expect(frame(11.2)).toBeCloseTo(11.2 + FRAME)
})

/** Two parts with a rest between them. Says when the second part began, in seconds that really went by. */
function playRest(voiceLasts: number) {
  const heard: number[] = []
  const story: Story = {
    number: 1, captions: {}, times: { speak: 10, heard: 11, end: 20 }, rests: [[3, 6]],
    beatAt: (t) => (t < 6 ? 'one' : 'two'),
    playSounds: (before, t) => void (before < 6 && t >= 6 && heard.push(t)),
  }
  startScene('home')
  useGame.setState({ screen: 'morning', beat: 'one' })
  let real = 0
  for (; clock.t < 6 && real < 20; real += FRAME) {
    if (real > 1 && voiceLasts && !sound.playing) sound.playing = { voice: {}, seconds: 0 }
    if (sound.playing && !sound.playing.isOver) {
      sound.playing.seconds += FRAME
      if (sound.playing.seconds >= voiceLasts) sound.playing.isOver = true
    }
    advanceClock(story, FRAME)
  }
  expect(heard).toHaveLength(1)
  return real
}

test('when a part is told, the clock leaves out the rest of it, and the next part still begins once', () => {
  expect(playRest(3.5)).toBeCloseTo(4.5, 0) // right after the voice
  sound.playing = undefined
  expect(playRest(1)).toBeCloseTo(3, 1) // not before there is nothing new to see
})

test('a voice that never came leaves time to read the words', () => {
  expect(playRest(0)).toBeCloseTo(6, 1)
})

const screens = (Object.keys(SCENES) as Screen[]).filter((screen) => storyOf(screen)?.rests)
test.each(screens)('%s: every rest ends where the next part begins', (screen) => {
  const { beatAt, rests } = storyOf(screen)!
  for (const [from, to] of rests!) {
    expect(from).toBeLessThan(to)
    expect(beatAt(from)).toBe(beatAt(to - 0.001))
    expect(beatAt(to)).not.toBe(beatAt(from))
  }
})
