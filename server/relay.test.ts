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
  const open = (origin = `http://${host}`, visitor?: string) =>
    new WebSocket(`ws://${host}/listen`, { origin, headers: visitor ? { 'CF-Connecting-IP': visitor } : {} })
  const openFrom = (visitor: string) => open(undefined, visitor)
  return { seen, open, openFrom, host }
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

const ONE_SECOND = 16_000 * 2
const HALF = Buffer.alloc(ONE_SECOND / 2 - 1000)

test('sound that comes faster than anyone can speak is stopped', async () => {
  const { seen, open } = await setup()
  const page = open()
  await next(page)
  const answers: any[] = []
  page.on('message', (data) => answers.push(JSON.parse(data.toString())))
  for (let i = 0; i < 60; i++) page.send(HALF)
  await expect.poll(() => answers.find(({ code }) => code)).toMatchObject({ code: 'too_fast' })
  expect(seen.frames.length).toBeLessThan(8)
})

test('the page can only send sound and say that it is done', async () => {
  const { seen, open } = await setup()
  const page = open()
  await next(page)
  page.send(JSON.stringify({ event: 'end' }))
  await expect.poll(() => seen.frames.length).toBe(1)
  page.send(JSON.stringify({ event: 'audio', audio: 'AAAA' }))
  page.send(Buffer.alloc(3200))
  expect(await next(page)).toMatchObject({ code: 'not_ours' })
  await new Promise((wait) => setTimeout(wait, 100))
  expect(seen.frames.length).toBe(1)
})

test('a message that is too big does not stop the server for others', async () => {
  const { open } = await setup()
  const page = open()
  await next(page)
  page.send(Buffer.alloc(20_000))
  await new Promise((closed) => page.once('close', closed))
  expect(await next(open())).toEqual({ event: 'session.begin' })
})

test('a class of 40 can speak at once behind one address, more mics have to wait', async () => {
  const { openFrom } = await setup()
  const pages = Array.from({ length: 40 }, () => openFrom('203.0.113.7'))
  const first = await Promise.all(pages.map(next))
  expect(first.every(({ event }) => event === 'session.begin')).toBe(true)
  expect(await next(openFrom('203.0.113.7'))).toMatchObject({ code: 'too_many' })
  expect(await next(openFrom('203.0.113.8'))).toEqual({ event: 'session.begin' })
  pages.forEach((page) => page.close())
})

test('every page comes with safety rules', async () => {
  const { host } = await setup()
  const { headers } = await fetch(`http://${host}/anything`)
  const policy = headers.get('content-security-policy')
  expect(policy).toContain("frame-ancestors 'none'")
  expect(policy).toContain(`wss://${host}`)
  expect(headers.get('x-frame-options')).toBe('DENY')
  expect(headers.get('x-content-type-options')).toBe('nosniff')
  expect(headers.get('permissions-policy')).toContain('microphone=(self)')
})
