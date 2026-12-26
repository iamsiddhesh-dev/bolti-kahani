import type { IncomingMessage } from 'node:http'

/** Any website can call us, but only our own page may spend credits. */
export function isOurPage({ headers }: IncomingMessage) {
  return URL.canParse(headers.origin ?? '') && new URL(headers.origin!).host === headers.host
}
