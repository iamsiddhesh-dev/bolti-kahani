import { createServer, type IncomingMessage } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'

const SARVAM_URL = 'wss://api.sarvam.ai/speech-to-text-realtime/ws'
const MAX_SESSION_MS = 20_000

export type RelayOptions = {
  getKey: () => string
  allowedOrigins: string[]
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
  const originOk = (req: IncomingMessage) =>
    options.allowedOrigins.includes(req.headers.origin ?? '')

  const http = createServer((_req, res) => void res.writeHead(404).end())

  const wss = new WebSocketServer({
    server: http,
    path: '/listen',
    maxPayload: 16_000,
    // Any website can reach localhost, so only our own page may spend credits.
    verifyClient: ({ req }: { req: IncomingMessage }) => originOk(req),
  })

  wss.on('connection', (browser) => {
    const tell = (event: object) => {
      if (browser.readyState === WebSocket.OPEN) browser.send(JSON.stringify(event))
    }
    const key = options.getKey()
    if (!key) {
      tell({ event: 'error', code: 'no_key', message: 'SARVAM_API_KEY is empty in .env' })
      return browser.close()
    }

    const sarvam = new WebSocket(sarvamUrl(options.upstreamUrl ?? SARVAM_URL), {
      headers: { 'API-SUBSCRIPTION-KEY': key },
      perMessageDeflate: false,
    })
    const limit = setTimeout(() => browser.close(), MAX_SESSION_MS)

    browser.on('message', (data, isBinary) => {
      if (sarvam.readyState === WebSocket.OPEN) sarvam.send(data, { binary: isBinary })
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
