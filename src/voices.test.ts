import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { hasVoice, loadVoices } from './voices'

const answer = vi.fn<(url: string) => Promise<Response>>()
beforeEach(() => {
  answer.mockReset()
  vi.stubGlobal('fetch', answer)
  vi.stubGlobal('OfflineAudioContext', class {
    decodeAudioData = async () => ({}) as AudioBuffer
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('after the internet was gone, a voice is loaded the next time it is needed', async () => {
  answer.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(new Response('mp3'))
  expect(await hasVoice('dropped')).toBe(false)
  expect(await hasVoice('dropped')).toBe(true)
  expect(answer).toHaveBeenCalledTimes(2)
})

test('a file that is really missing is asked for only once', async () => {
  answer.mockResolvedValue(new Response(null, { status: 404 }))
  expect(await hasVoice('missing')).toBe(false)
  expect(await hasVoice('missing')).toBe(false)
  expect(answer).toHaveBeenCalledTimes(1)
})

test('a voice that is here is not loaded again', async () => {
  answer.mockImplementation(async () => new Response('mp3'))
  await loadVoices(['here', 'here'])
  await loadVoices(['here'])
  expect(answer).toHaveBeenCalledTimes(1)
})
