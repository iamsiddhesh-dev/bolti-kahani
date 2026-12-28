import { afterEach, expect, test, vi } from 'vitest'
import { NO_TALK, useGame } from '../store'
import { startScene, withVoice } from './clock'

const { sound } = vi.hoisted(() => ({ sound: { playing: undefined as { voice: object; seconds: number } | undefined } }))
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
