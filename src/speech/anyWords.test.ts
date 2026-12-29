import { beforeEach, expect, test, vi } from 'vitest'
import { useProgress } from '../progress'
import { useGame } from '../store'
import { takeTurn, waitForChild } from './turn'

type Heard = [text: string, isFinal: boolean]
const mic = vi.hoisted(() => ({ hears: [] as Heard[] }))
vi.mock('../voices', () => ({ hush: () => {} }))
vi.mock('./listen', () => ({
  isMicOff: () => false,
  listen: ({ onHeard }: { onHeard: (...heard: Heard) => void }) => ({
    done: Promise.resolve().then(() => mic.hears.forEach((heard) => onHeard(...heard))),
    stop: () => {},
  }),
}))

beforeEach(() => {
  mic.hears = []
  useProgress.setState({ said: [] })
  useGame.setState({ said: false, help: false })
})

test('after they said it together, wrong words are enough. They are not remembered as said right', async () => {
  mic.hears = [['Bhediya', false], ['Bhediya.', true]]
  expect(await takeTurn('Wolf! Wolf!', true)).toBeUndefined()
  expect(useGame.getState()).toMatchObject({ said: true, mic: 'done' })
  expect(useProgress.getState().said).toEqual([])
})

test('words are enough too if the mic shuts before the pause', async () => {
  mic.hears = [['Bhediya', false]]
  expect(await takeTurn('Wolf! Wolf!', true)).toBeUndefined()
  expect(useGame.getState().said).toBe(true)
})

test('silence never moves the story', async () => {
  mic.hears = [[' ', true]]
  expect(await takeTurn('Wolf! Wolf!', true)).toBe('')
  expect(useGame.getState().said).toBe(false)
  waitForChild()
  expect(useGame.getState()).toMatchObject({ said: false, mic: 'missed', help: true })
})

test('before that, wrong words are a miss', async () => {
  mic.hears = [['Bhediya.', true]]
  expect(await takeTurn('Wolf! Wolf!')).toBe('Bhediya.')
  expect(useGame.getState().said).toBe(false)
})
