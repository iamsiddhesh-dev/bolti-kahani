import type { AddressInfo } from 'node:net'
import { afterEach, expect, test } from 'vitest'
import { WebSocket, WebSocketServer } from 'ws'
import { dailyBudget } from './budget.ts'
import { createRelay } from './relay.ts'

const closers: (() => void)[] = []
afterEach(() => closers.splice(0).forEach((close) => close()))

async function setup({ key = 'test-key', minutes = 1 } = {}) {
  const seen = { key: '', url: '', frames: [] as { size: number; isBinary: boolean }[] }
  const sarvam = new WebSocketServer({ port: 0, host: '127.0.0.1' })
  await new Promise<void>((ready) => sarvam.once('listening', ready))
  sarvam.on('connection', (socket, req) => {
    seen.key = String(req.headers['api-subscription-key'])
    seen.url = req.url ?? ''
    socket.send(JSON.stringify({ event: 'session.begin' }))
    socket.on('message', (data: Buffer, isBinary) => {
      seen.frames.push({ size: data.length, isBinary })
      if (isBinary) socket.send(JSON.stringify({ event: 'transcript.partial', text: 'Wolf' }))
    })
  })
  const relay = createRelay({
    getKey: () => key,
    budget: dailyBudget(minutes),
    upstreamUrl: `ws://127.0.0.1:${(sarvam.address() as AddressInfo).port}`,
  })
  await new Promise<void>((ready) => relay.listen(0, '127.0.0.1', ready))
  closers.push(() => sarvam.close(), () => relay.close())
  const host = `127.0.0.1:${(relay.address() as AddressInfo).port}`
  const open = (origin = `http://${host}`) => new WebSocket(`ws://${host}/listen`, { origin })
  return { seen, open }
}

const next = (socket: WebSocket) =>
  new Promise<any>((resolve) => socket.once('message', (data) => resolve(JSON.parse(data.toString()))))

test('audio goes up as raw binary and text comes back', async () => {
  const { seen, open } = await setup()
  const page = open()
  expect(await next(page)).toEqual({ event: 'session.begin' })
  page.send(Buffer.alloc(3200))
  expect(await next(page)).toEqual({ event: 'transcript.partial', text: 'Wolf' })
  page.close()
  expect(seen.frames).toEqual([{ size: 3200, isBinary: true }])
  expect(seen.key).toBe('test-key')
  expect(new URL(seen.url, 'ws://x').searchParams.get('language_code')).toBe('en-IN')
})

test('an empty key is reported and nothing is opened', async () => {
  const { seen, open } = await setup({ key: '' })
  const page = open()
  expect(await next(page)).toMatchObject({ event: 'error', code: 'no_key' })
  expect(seen.url).toBe('')
})

test('other websites are refused', async () => {
  const { open } = await setup()
  const page = open('https://example.com')
  const error = await new Promise<Error>((resolve) => page.once('error', resolve))
  expect(error.message).toContain('401')
})

test('speech stops when the daily limit is reached', async () => {
  const oneChunk = 3200 / (60 * 16_000 * 2)
  const { seen, open } = await setup({ minutes: oneChunk })
  const page = open()
  await next(page)
  page.send(Buffer.alloc(3200))
  expect(await next(page)).toMatchObject({ event: 'error', code: 'daily_limit' })
  expect(seen.frames).toEqual([])
  expect(await next(open())).toMatchObject({ event: 'error', code: 'daily_limit' })
})
