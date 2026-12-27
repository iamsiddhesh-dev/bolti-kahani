import { afterEach, expect, test } from 'vitest'
import { NO_TALK, useGame } from '../store'
import { startScene } from './clock'

afterEach(() => useGame.setState({ screen: 'home', talk: NO_TALK }))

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
