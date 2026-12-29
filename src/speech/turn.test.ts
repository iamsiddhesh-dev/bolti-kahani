import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useGame } from '../store'
import { endTurn, takeFreeTurn, takeTurn } from './turn'

let openMic: () => Promise<unknown>
beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('navigator', { userAgent: '', mediaDevices: { getUserMedia: () => openMic() } })
})
afterEach(() => {
  endTurn()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
const refuse = (name: string) => () => Promise.reject(new DOMException('no', name))

test.each(['NotAllowedError', 'NotFoundError'])('with no mic (%s) the flower says so, and doesn’t blame the child', async (name) => {
  openMic = refuse(name)
  expect(await takeTurn('Come here!')).toBeUndefined()
  expect(useGame.getState()).toMatchObject({ mic: 'blocked', help: true, said: false })
  expect(await takeFreeTurn(() => {})).toBeUndefined()
  expect(useGame.getState().mic).toBe('blocked')
})

/** The mic opens, and then the speech connection fails. */
function brokenSpeech(problem: Error, internet: () => Promise<unknown>) {
  openMic = async () => ({ active: true, getTracks: () => [{ stop() {} }] })
  vi.stubGlobal('AudioContext', class {
    audioWorklet = { addModule: () => Promise.reject(problem) }
    close = async () => {}
  })
  vi.stubGlobal('fetch', internet)
}
const closed = new Error('the speech connection closed')
const spent = new Error('no speech left for today', { cause: 'daily_limit' })
const works = async () => ({})
const isGone = () => Promise.reject(new TypeError('Failed to fetch'))

test.each([
  ['missed', 'speech fails but the internet works', closed, works],
  ['offline', 'the internet is gone', closed, isGone],
  ['resting', 'today’s speaking time is used up', spent, works],
] as const)('it says “%s” when %s, and the help menu has a way on', async (mic, _, problem, internet) => {
  brokenSpeech(problem, internet)
  expect(await takeTurn('Come here!')).toBeUndefined()
  expect(useGame.getState()).toMatchObject({ mic, help: true, said: false })
})

test('a tap tries again: after a refusal the flower gets ready once more', async () => {
  openMic = refuse('NotAllowedError')
  await takeTurn('Come here!')
  openMic = () => new Promise(() => {})
  void takeTurn('Come here!')
  expect(useGame.getState()).toMatchObject({ mic: 'ready', help: false })
})
