import { createServer, type IncomingMessage, type RequestListener } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'
import type { Budget } from './budget.ts'
import { isOurPage } from './ourPage.ts'

const SARVAM_URL = 'wss://api.sarvam.ai/speech-to-text-realtime/ws'
const MAX_SESSION_MS = 20_000

export type RelayOptions = {
  getKey: () => string
  budget: Budget
  /** Serves the game itself. */
  site?: RequestListener
  /** Answers the child in scene 5. */
  talk?: RequestListener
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
  const http = createServer((req, res) => (talk && req.url === '/villager' ? talk(req, res) : site(req, res)))

  const wss = new WebSocketServer({
    server: http,
    path: '/listen',
    maxPayload: 16_000,
    verifyClient: ({ req }: { req: IncomingMessage }) => isOurPage(req),
  })

  wss.on('connection', (browser) => {
    const tell = (event: object) => {
      if (browser.readyState === WebSocket.OPEN) browser.send(JSON.stringify(event))
    }
    const refuse = (code: string, message: string) => {
      tell({ event: 'error', code, message })
      browser.close()
    }
    const key = options.getKey()
    if (!key) return refuse('no_key', 'SARVAM_API_KEY is empty')
    if (budget.isSpent()) return refuse('daily_limit', 'no speech left for today')

    const sarvam = new WebSocket(sarvamUrl(options.upstreamUrl ?? SARVAM_URL), {
      headers: { 'API-SUBSCRIPTION-KEY': key },
      perMessageDeflate: false,
    })
    const limit = setTimeout(() => browser.close(), MAX_SESSION_MS)

    browser.on('message', (data: Buffer, isBinary) => {
      if (sarvam.readyState !== WebSocket.OPEN) return
      if (isBinary) budget.spend(data.length)
      if (budget.isSpent()) return refuse('daily_limit', 'no speech left for today')
      sarvam.send(data, { binary: isBinary })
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
    })
  })

  return http
}
