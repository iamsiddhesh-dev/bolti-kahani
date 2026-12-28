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

/** A browser where the sound works up to `stuckAt`, and never answers from there on. */
async function stuckBrowser(stuckAt: 'mic' | 'worklet' | 'speech' | 'close') {
  const never = new Promise<never>(() => {})
  let openMics = 0
  let isAsked = false
  const mic = async () => {
    if (isAsked && stuckAt === 'mic') return never
    isAsked = true
    openMics++
    const stream = { active: true, getTracks: () => [{ stop: () => ((stream.active = false), openMics--) }] }
    return stream
  }
  const speech = await browser('granted', mic)
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('location', { protocol: 'https:', host: 'here' })
  vi.stubGlobal('AudioContext', class {
    audioWorklet = { addModule: () => (stuckAt === 'worklet' ? never : Promise.resolve()) }
    createMediaStreamSource = () => ({ connect() {}, disconnect() {} })
    close = () => (stuckAt === 'close' ? never : Promise.resolve())
  })
  vi.stubGlobal('AudioWorkletNode', class { port = {} })
  vi.stubGlobal('WebSocket', class {
    static OPEN = 1
    readyState = 0
    onclose?: () => void
    constructor() {
      if (stuckAt === 'close') setTimeout(() => this.onclose?.(), 100)
    }
    close() {}
  })
  return { ...speech, openMics: () => openMics }
}

test.each(['mic', 'worklet', 'speech', 'close'] as const)('if the sound gets stuck at "%s", the turn ends and the child can try again', async (stuckAt) => {
  vi.useFakeTimers()
  const { askForMic, listen, openMics } = await stuckBrowser(stuckAt)
  await askForMic()
  const nothing = () => {}
  const { done } = listen(
    { onListening: nothing, onVoice: nothing, onHeard: nothing, onLoudness: nothing },
    { startMs: 14_000, quietMs: 1_000, longestMs: 16_000 },
  )
  const ended = vi.fn()
  done.catch(ended)
  await vi.advanceTimersByTimeAsync(9_500)
  expect(ended).toHaveBeenCalledOnce()
  expect(openMics()).toBe(0)
  vi.useRealTimers()
})
