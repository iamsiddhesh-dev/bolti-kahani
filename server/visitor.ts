import type { IncomingMessage } from 'node:http'

/**
 * Who is calling, to share fairly. Kept in memory only: never write it to a log or a file.
 * Render stands behind Cloudflare, which sets this header itself and refuses a visitor who sends their own (tried Dec 27, 2026).
 * X-Forwarded-For can be faked. Without the header nobody can be told apart, and then only the limits for everyone count.
 */
export function visitorOf({ headers }: IncomingMessage) {
  const address = headers['cf-connecting-ip']
  if (typeof address !== 'string' || !address) return undefined
  return address.includes(':') ? networkOf(address) : address
}

/** One phone has millions of these long addresses. Their first half stays the same. */
function networkOf(address: string) {
  const [start, end] = address.toLowerCase().split('::').map((half) => half.split(':').filter(Boolean))
  const zeros = end ? Array(Math.max(0, 8 - start.length - end.length)).fill('0') : []
  return [...start, ...zeros, ...(end ?? [])].slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':')
}
