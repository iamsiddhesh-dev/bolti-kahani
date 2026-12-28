import { createServer, type IncomingMessage, type RequestListener } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'
import { secondsOf, speedLimit, type Budget } from './budget.ts'
import { isOurPage } from './ourPage.ts'
import { protect } from './protect.ts'
import type { createTalk } from './talk.ts'
import { visitorOf } from './visitor.ts'

const SARVAM_URL = 'wss://api.sarvam.ai/speech-to-text-realtime/ws'
const MAX_SESSION_MS = 20_000
/** Real sound can't come faster than it is spoken. This much more is fine, for a slow network that catches up. */
const SPARE_SECONDS = 2

/** A whole class of 40 may speak at the same moment, all behind one address. */
const MICS_AT_ONCE = 40
/** That class opens about 80 mics a minute. Sarvam takes 150 a minute from all of us. */
const MICS_PER_MINUTE = 100

export type RelayOptions = {
  getKey: () => string
  budget: Budget
  /** Serves the game itself. */
  site?: RequestListener
  /** Answers what the child says in their own words. */
  talk?: ReturnType<typeof createTalk>
  upstreamUrl?: string
}

function sarvamUrl(base: string): string {
  const url = new URL(base)
  const params: Record<string, string> = {
    model: 'saaras:v4',
    language_code: 'en-IN',
    stream_type: 'fast',
    encoding: 'linear16',
    sample_rate: '16000',
    endpointing: 'vad',
    silence_duration_ms: '500',
  }
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value)
  return url.href
}

export function createRelay(options: RelayOptions) {
  const { budget, talk, site = (_req, res) => void res.writeHead(404).end() } = options
  const http = createServer((req, res) => {
    protect(req, res)
    if (talk?.has(req.url)) talk(req, res)
    else site(req, res)
  })

  const wss = new WebSocketServer({
    server: http,
    path: '/listen',
    maxPayload: 16_000,
    verifyClient: ({ req }: { req: IncomingMessage }) => isOurPage(req),
  })

  const isSlowEnough = speedLimit(MICS_AT_ONCE, MICS_PER_MINUTE)
  const openMics = new Map<string, number>()

  wss.on('connection', (browser, req) => {
    browser.on('error', () => {}) // a message that is too big would stop the whole server. ws closes this page itself
    const visitor = visitorOf(req)
    const tell = (event: object) => {
      if (browser.readyState === WebSocket.OPEN) browser.send(JSON.stringify(event))
    }
    const refuse = (code: string, message: string) => {
      tell({ event: 'error', code, message })
      browser.close()
    }
    const key = options.getKey()
    if (!key) return refuse('no_key', 'SARVAM_API_KEY is empty')
    if (budget.isSpent(visitor)) return refuse('daily_limit', 'no speech left for today')
    const mics = visitor === undefined ? 0 : (openMics.get(visitor) ?? 0)
    if (mics >= MICS_AT_ONCE || !isSlowEnough(visitor)) return refuse('too_many', 'too many mics from one place')
    if (visitor !== undefined) openMics.set(visitor, mics + 1)

    const sarvam = new WebSocket(sarvamUrl(options.upstreamUrl ?? SARVAM_URL), {
      headers: { 'API-SUBSCRIPTION-KEY': key },
      perMessageDeflate: false,
    })
    const limit = setTimeout(() => browser.close(), MAX_SESSION_MS)
    const openedAt = performance.now()
    let seconds = 0

    browser.on('message', (data: Buffer, isBinary) => {
      // A page that was told to go could still send.
      if (sarvam.readyState !== WebSocket.OPEN || browser.readyState !== WebSocket.OPEN) return
      // Sarvam also takes sound inside a text message, and that would not be counted. Our page only says that it is done.
      if (!isBinary) return isEnd(data) ? sarvam.send(END) : refuse('not_ours', 'only sound, please')
      seconds += secondsOf(data.length)
      if (seconds > (performance.now() - openedAt) / 1000 + SPARE_SECONDS) return refuse('too_fast', 'nobody speaks this fast')
      budget.spend(data.length, visitor)
      if (budget.isSpent(visitor)) return refuse('daily_limit', 'no speech left for today')
      sarvam.send(data, { binary: true })
    })
    sarvam.on('message', (data) => {
      if (browser.readyState === WebSocket.OPEN) browser.send(data.toString())
    })
    sarvam.on('error', (error) => {
      tell({ event: 'error', code: 'upstream', message: error.message })
    })
    sarvam.on('close', (code) => {
      tell({ event: 'closed', code })
      browser.close()
    })
    browser.on('close', () => {
      clearTimeout(limit)
      sarvam.close()
      if (visitor === undefined) return
      const left = openMics.get(visitor)! - 1
      if (left) openMics.set(visitor, left)
      else openMics.delete(visitor)
    })
  })

  return http
}

const END = JSON.stringify({ event: 'end' })
const isEnd = (data: Buffer) => data.toString() === END
