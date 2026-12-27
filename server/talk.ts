import type { IncomingMessage, RequestListener } from 'node:http'
import type { Budget } from './budget.ts'
import { isOurPage } from './ourPage.ts'
import { LANGUAGES } from './meaning.ts'
import { withoutSarvam, type createVillager, type Question } from './villager.ts'

const MOST_BYTES = 4_000
const MOST_LETTERS = 300

/**
 * The page posts what the child said, what Dada ji said last, and how the talk went so far: a `Question`. It gets an `Answer` back.
 * When today's answers are used up he only has his recorded lines, so the story still ends well.
 */
export function createTalk(answer: ReturnType<typeof createVillager>, limit: Budget): RequestListener {
  return async (req, res) => {
    const reply = (status: number, body: object) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST') return reply(405, { error: 'post only' })
    if (!isOurPage(req)) return reply(403, { error: 'only for our own page' })
    const question = readQuestion(await readBody(req))
    if (!question) return reply(400, { error: 'not a question' })

    if (limit.isSpent()) return reply(200, withoutSarvam(question))
    limit.spend(1)
    // The page hangs up when the child goes on talking.
    const gone = new AbortController()
    res.on('close', () => gone.abort())
    reply(200, await answer(question, gone.signal))
  }
}

/** Gives nothing if the body is too long or stops halfway. */
async function readBody(req: IncomingMessage) {
  let body = ''
  try {
    for await (const chunk of req.setEncoding('utf8')) {
      if (body.length > MOST_BYTES) continue // read the rest, so the answer can still be sent
      body += chunk
    }
  } catch {
    return ''
  }
  return body.length > MOST_BYTES ? '' : body
}

function readQuestion(body: string): Question | undefined {
  try {
    const { said, asked, turn, tries, language } = JSON.parse(body)
    const isText = (text: unknown) => typeof text === 'string' && text.trim() !== '' && text.length <= MOST_LETTERS
    if (isText(said) && isText(asked) && [1, 2, 3, 4].includes(turn) && [0, 1, 2].includes(tries) && LANGUAGES.includes(language)) {
      return { said, asked, turn, tries, language }
    }
  } catch {
    // Not JSON.
  }
}
