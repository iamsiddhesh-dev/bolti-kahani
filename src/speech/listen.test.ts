import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())

/** A fresh copy each time, because it remembers a yes. */
async function browser(state: string | null, mic: () => Promise<unknown>) {
  vi.resetModules()
  const query = async () => (state ? { state } : Promise.reject(new TypeError('no such permission')))
  vi.stubGlobal('navigator', { userAgent: '', permissions: { query }, mediaDevices: { getUserMedia: mic } })
  return import('./listen')
}
const open = async () => ({ active: true, getTracks: () => [{ stop() {} }] })
const refuse = () => Promise.reject(new Error('NotAllowedError'))

test('the mic question is only explained when the browser is going to ask it', async () => {
  expect(await (await browser('prompt', open)).micWillAsk()).toBe(true)
  expect(await (await browser(null, open)).micWillAsk()).toBe(true)
  expect(await (await browser('granted', open)).micWillAsk()).toBe(false)
  expect(await (await browser('denied', refuse)).micWillAsk()).toBe(false)
})

test('it is explained once in a visit, even if the browser forgets the yes', async () => {
  const { askForMic, micWillAsk } = await browser('prompt', open)
  expect(await askForMic()).toBe(true)
  expect(await micWillAsk()).toBe(false)
})

test('after a no it is explained again', async () => {
  const { askForMic, micWillAsk } = await browser('prompt', refuse)
  expect(await askForMic()).toBe(false)
  expect(await micWillAsk()).toBe(true)
})
