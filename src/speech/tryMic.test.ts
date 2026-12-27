import { beforeEach, expect, test, vi } from 'vitest'
import { stopTryMic, tryMic } from './tryMic'

const micClosed = vi.hoisted(() => vi.fn())
vi.mock('../sound', () => ({ micClosed }))

const stopTrack = vi.fn()
const closeAudio = vi.fn(async () => {})
const onOpen = vi.fn()
const onVoice = vi.fn()
let sound = 0
let askBrowser: () => Promise<unknown>

class FakeAudio {
  createAnalyser = () => ({ fftSize: 8, getFloatTimeDomainData: (samples: Float32Array) => samples.fill(sound) })
  createMediaStreamSource = () => ({ connect: () => {} })
  close = closeAudio
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  const stream = { getTracks: () => [{ stop: stopTrack }] }
  askBrowser = async () => stream
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('AudioContext', FakeAudio)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => askBrowser() } })
})

function expectShut() {
  expect(stopTrack).toHaveBeenCalledOnce()
  expect(closeAudio).toHaveBeenCalledOnce()
  expect(micClosed).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
}

test('a voice is heard, and the mic shuts by itself', async () => {
  sound = 0.1
  const answer = tryMic({ onOpen, onVoice })
  await vi.advanceTimersByTimeAsync(5_000)
  expect(await answer).toBe('works')
  expect(onVoice).toHaveBeenCalledOnce()
  expectShut()
})

test('a quiet room is not a voice', async () => {
  sound = 0.005
  const answer = tryMic({ onOpen, onVoice })
  await vi.advanceTimersByTimeAsync(5_000)
  expect(await answer).toBe('quiet')
  expect(onVoice).not.toHaveBeenCalled()
  expectShut()
})

test('leaving the page shuts the mic at once', async () => {
  const answer = tryMic({ onOpen, onVoice })
  await vi.advanceTimersByTimeAsync(1_000)
  stopTryMic()
  expect(await answer).toBe('stopped')
  expectShut()
})

test('leaving while the browser asks never starts to listen', async () => {
  const answer = tryMic({ onOpen, onVoice })
  stopTryMic()
  expect(await answer).toBe('stopped')
  expect(onOpen).not.toHaveBeenCalled()
  expectShut()
})

test('the browser says no', async () => {
  askBrowser = async () => {
    throw new Error('NotAllowedError')
  }
  expect(await tryMic({ onOpen, onVoice })).toBe('blocked')
})
