import { beforeEach, expect, test, vi } from 'vitest'
import { useProgress } from '../progress'
import { line } from '../scenes/shout/words'
import { useGame } from '../store'
import { stopCoach } from './coach'
import { hearPractice, practise } from './practice'

const { log, turns } = vi.hoisted(() => ({ log: [] as string[], turns: [] as (string | undefined)[] }))

vi.mock('../voices', () => ({
  hush: () => {},
  say: async (...names: string[]) => void log.push(names.join(' ')),
}))
vi.mock('./turn', () => ({
  endTurn: () => {},
  waitForChild: () => log.push('wait'),
  takeTurn: async () => {
    log.push('mic')
    const heard = turns.shift()
    if (heard === undefined) useGame.setState({ said: true })
    return heard
  },
}))

const SAID = undefined
const look = {
  onOpen: (isOpen: boolean) => void log.push(isOpen ? 'open' : 'shut'),
  onSpoke: () => void log.push('spoke'),
}

beforeEach(() => {
  stopCoach()
  log.length = turns.length = 0
  useGame.setState({ said: false })
  useProgress.setState({ language: 'hi', narrator: 'calm' })
})

test('they hear only what it means, and say the English from memory', async () => {
  turns.push(SAID)
  await practise(line, look)
  expect(log).toEqual(['shut', 'hi/calm/2-line', 'hi/calm/now-you', 'shut', 'mic', 'spoke'])
})

test('a child who listens in English hears the line, and then it shuts', async () => {
  useProgress.setState({ language: 'en' })
  turns.push(SAID)
  await practise(line, look)
  expect(log[0]).toBe('open')
  expect(log[1]).toMatch(/english\/2-line$|en\/calm\/2-line$/)
  expect(log.slice(-3)).toEqual(['shut', 'mic', 'spoke'])
})

test('after one miss they see and hear the English, after two they say it together', async () => {
  turns.push('', '', SAID)
  await practise(line, look)
  expect(log).toEqual([
    'shut', 'hi/calm/2-line', 'hi/calm/now-you', 'shut', 'mic',
    'open', 'hi/calm/english/2-line', 'hi/calm/now-you', 'mic',
    'open', 'hi/calm/together', 'hi/calm/english/2-line', 'hi/calm/now-you', 'mic', 'spoke',
  ])
  expect(useGame.getState().aside).toBeNull()
})

test('silence is not speaking, but wrong words are', async () => {
  turns.push('', 'bananas', '', '')
  await practise(line, look)
  expect(log.filter((entry) => entry === 'spoke')).toHaveLength(1)
  expect(log.at(-1)).toBe('wait') // quiet to the end
})

test('asking for help is not a miss', async () => {
  turns.push(SAID, '', SAID)
  await practise(line, look)
  log.length = 0
  await hearPractice(line, look)
  expect(log.slice(0, 4)).toEqual(['open', 'hi/calm/english/2-line', 'hi/calm/now-you', 'mic'])
  expect(log).not.toContain('hi/calm/together')
  expect(log.filter((entry) => entry === 'mic')).toHaveLength(2)
})
