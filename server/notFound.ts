import type { IncomingMessage, ServerResponse } from 'node:http'

/** Somebody opened a wrong link. A missing voice or picture is asked for by our own page, and gets no page back. */
export function wantsPage({ method, url = '', headers }: Pick<IncomingMessage, 'method' | 'url' | 'headers'>) {
  const [path] = url.split('?')
  const isFile = /\.(?!html$)[^./]+$/.test(path)
  return method === 'GET' && !isFile && Boolean(headers.accept?.includes('text/html'))
}

/** Answers with 404, and with `page` if a person is looking. */
export const notFound = (page: Buffer | string) => (req: IncomingMessage, res: ServerResponse) => {
  if (!wantsPage(req)) return void res.writeHead(404).end()
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(page)
}
