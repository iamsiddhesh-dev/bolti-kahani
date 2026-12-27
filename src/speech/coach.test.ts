import { beforeEach, expect, test, vi } from 'vitest'
import { line } from '../scenes/shout/words'
import { useGame } from '../store'
import { coach, hearAgain, hearLine, stopCoach } from './coach'

const { log, shown, turns } = vi.hoisted(() => ({ log: [] as string[], shown: [] as string[], turns: [] as (() => Promise<boolean>)[] }))

vi.mock('../voices', () => ({
  voicesDone: async () => {},
  hush: () => {},
  async say(...names: string[]) {
    log.push(`start ${names.join(' ')}`)
    const { aside, mic } = useGame.getState()
    shown.push(aside?.voice ?? mic)
    await new Promise((done) => setTimeout(done, 5))
    log.push('quiet')
  },
}))
vi.mock('./turn', () => ({
  endTurn: () => {},
  skipTurn: () => log.push('go on'),
  takeTurn: () => {
    log.push('mic')
    return turns.shift()!()
  },
}))

const missed = async () => true
const heard = async () => false
const NOW_YOU = ['start hi/calm/now-you', 'quiet', 'mic']
const FIRST_TIME = ['start hi/calm/2-line hi/calm/english/2-line', 'quiet', ...NOW_YOU]

beforeEach(() => {
  stopCoach()
  log.length = shown.length = turns.length = 0
})

test('the mic opens only after the narrator is quiet', async () => {
  turns.push(heard)
  await coach(line)
  expect(log).toEqual(FIRST_TIME)
})

test('stuck once: the narrator helps, and the child tries again', async () => {
  turns.push(missed, heard)
  await coach(line)
  expect(log).toEqual([...FIRST_TIME, 'start hi/calm/2-stuck', 'quiet', 'start hi/calm/english/2-line', 'quiet', ...NOW_YOU])
})

test('stuck twice: they say it together, and the story goes on', async () => {
  turns.push(missed, missed)
  await coach(line)
  expect(log.slice(-5)).toEqual(['start hi/calm/together', 'quiet', 'start hi/calm/english/2-line', 'quiet', 'go on'])
  expect(log.filter((entry) => entry === 'mic')).toHaveLength(2)
  expect(useGame.getState().aside).toBeNull()
})

test('hearing the line again is not a miss', async () => {
  turns.push(() => new Promise(() => {}), missed, heard)
  void coach(line)
  await vi.waitFor(() => expect(log).toContain('mic'))
  await hearLine(line)
  expect(log).toContain('start hi/calm/2-stuck')
  expect(log).not.toContain('go on')
})

test('leaving the scene stops the narrator from opening the mic', async () => {
  const speaking = coach(line)
  await vi.waitFor(() => expect(log).toHaveLength(1), { interval: 1 })
  stopCoach()
  await speaking
  expect(log).not.toContain('mic')
})

test('every voice has its own words on screen, also after a miss and when it is heard again', async () => {
  turns.push(missed, missed)
  await hearAgain(line)
  // The line is on its card, so then there is no caption. 'next' is the flower saying "Now you!".
  expect(shown).toEqual(['2-start', '2-trick', 'off', 'next', '2-stuck', 'off', 'next', 'together', 'together'])
})
