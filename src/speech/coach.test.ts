import { beforeEach, expect, test, vi } from 'vitest'
import { line as gold } from '../scenes/gold/words'
import { line } from '../scenes/shout/words'
import { line as silver } from '../scenes/silver/words'
import { useGame } from '../store'
import { coach, hearAgain, hearLine, stopCoach } from './coach'

const { log, shown, turns } = vi.hoisted(() => ({ log: [] as string[], shown: [] as string[], turns: [] as (() => Promise<string | undefined>)[] }))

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
  waitForChild: () => log.push('wait'),
  takeTurn: (_: string, anything?: boolean) => {
    log.push(anything ? 'mic for anything' : 'mic')
    return turns.shift()!()
  },
}))

const missed = async () => ''
const heard = async () => undefined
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

const TOGETHER = ['start hi/calm/together', 'quiet', 'start hi/calm/english/2-line', 'quiet', 'start hi/calm/now-you', 'quiet', 'mic for anything']

test('stuck twice: they say it together, and then anything the child says is enough', async () => {
  turns.push(missed, missed, heard)
  await coach(line)
  expect(log.slice(-7)).toEqual(TOGETHER)
  expect(log.filter((entry) => entry === 'mic')).toHaveLength(2)
  expect(useGame.getState().aside).toBeNull()
})

test('still quiet after that: she invites them once more, and then the story waits', async () => {
  turns.push(missed, missed, missed, missed)
  await coach(line)
  expect(log.slice(-15)).toEqual([...TOGETHER, ...TOGETHER, 'wait'])
  // From the help menu they hear it again, and it goes on from there.
  turns.push(missed, heard)
  await hearAgain(line)
  expect(log.slice(-7)).toEqual(TOGETHER)
})

test('hearing the line again is not a miss', async () => {
  turns.push(() => new Promise(() => {}), missed, heard)
  void coach(line)
  await vi.waitFor(() => expect(log).toContain('mic'))
  await hearLine(line)
  expect(log).toContain('start hi/calm/2-stuck')
  expect(log).not.toContain('start hi/calm/together')
})

test('leaving the scene stops the narrator from opening the mic', async () => {
  const speaking = coach(line)
  await vi.waitFor(() => expect(log).toHaveLength(1), { interval: 1 })
  stopCoach()
  await speaking
  expect(log).not.toContain('mic')
})

test('every voice has its own words on screen, also after a miss and when it is heard again', async () => {
  turns.push(missed, missed, heard)
  await hearAgain(line)
  // The line is on its card, so then there is no caption. 'next' is the flower saying "Now you!".
  expect(shown).toEqual(['2-start', '2-trick', 'off', 'next', '2-stuck', 'off', 'next', 'together', 'together', 'next'])
})

test.each(['yes it is mine', 'Yes!', 'haan', 'हाँ, मेरी है', 'ho majhi ahe', 'mine'])('“%s” to the gold axe: the fairy asks once more, and then the narrator helps', async (heard) => {
  turns.push(async () => heard, missed, async () => undefined)
  await coach(gold)
  expect(log).toContain('start w3-shiny')
  expect(log).not.toContain('start hi/calm/w3-stuck')
  expect(log.at(-1)).toBe('mic for anything')
})

test.each(['', 'no', 'not mine', 'nahi haan', 'नहीं', 'honest'])('“%s” to the gold axe is no yes', async (heard) => {
  turns.push(async () => heard, missed, async () => undefined)
  await coach(gold)
  expect(log).toContain('start hi/calm/w3-stuck')
  expect(log).not.toContain('start w3-shiny')
})

test('a line they know already: they say it alone first, and hear it when they are stuck', async () => {
  turns.push(missed, heard)
  await coach(silver)
  expect(log).toEqual(['start ', 'quiet', ...NOW_YOU, 'start hi/calm/w3-stuck', 'quiet', 'start hi/calm/english/w3-line', 'quiet', ...NOW_YOU])
})
