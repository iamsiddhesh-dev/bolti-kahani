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

test('when something else fails, like the network, it doesn’t say that the mic is off', async () => {
  openMic = async () => ({ active: true, getTracks: () => [{ stop() {} }] })
  vi.stubGlobal('AudioContext', class {
    audioWorklet = { addModule: () => Promise.reject(new Error('the speech connection closed')) }
    close = async () => {}
  })
  expect(await takeTurn('Come here!')).toBeUndefined()
  expect(useGame.getState()).toMatchObject({ mic: 'missed', help: true })
})

test('a tap tries again: after a refusal the flower gets ready once more', async () => {
  openMic = refuse('NotAllowedError')
  await takeTurn('Come here!')
  openMic = () => new Promise(() => {})
  void takeTurn('Come here!')
  expect(useGame.getState()).toMatchObject({ mic: 'ready', help: false })
})
