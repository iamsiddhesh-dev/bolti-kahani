import type { IncomingMessage, ServerResponse } from 'node:http'

/** Safety rules the browser follows for our page. If the game needs a new kind of file, `POLICY` has to allow it. */
export function protect({ headers }: IncomingMessage, res: ServerResponse) {
  // Older iPhones don't count our own live link as 'self', so it is named.
  const host = /^[\w.:-]+$/.test(headers.host ?? '') ? headers.host : ''
  res.setHeader('Content-Security-Policy', host ? `${POLICY}; connect-src 'self' blob: ws://${host} wss://${host}` : `${POLICY}; connect-src 'self' blob:`)
  res.setHeader('X-Frame-Options', 'DENY') // for browsers that don't know frame-ancestors
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()')
}

const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'", // the people and the wolf are packed small, and WebAssembly unpacks them
  "img-src 'self' data: blob:", // blob: the pictures inside the 3D models
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ')
