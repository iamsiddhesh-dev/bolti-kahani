import type { IncomingMessage, RequestListener } from 'node:http'
import { speedLimit, type Budget } from './budget.ts'
import type { Answer } from './character.ts'
import { LANGUAGES, type Language } from './meaning.ts'
import { isOurPage } from './ourPage.ts'
import { visitorOf } from './visitor.ts'

const MOST_BYTES = 4_000
const MOST_LETTERS = 300

/** A class of 40 behind one address asks about 160 questions in 3 minutes. Sarvam's writer takes 60 a minute from all of us. */
const ANSWERS_AT_ONCE = 60
const ANSWERS_PER_MINUTE = 40

/** What the page posts: what the child said, what they were asked, and how the talk went so far. */
export type Asked = {
  said: string
  asked: string
  /** Which of the things to tell the child is at. Dada ji only has one. */
  part: number
  /** How many times the child has spoken in this part, with this one. */
  turn: number
  /** How many times in this part the child was quiet, or said something that doesn't fit. */
  tries: number
  language: Language
}

export type Character = {
  /** Never fails. `gone` is for a child who went on talking. */
  answer: (asked: Asked, gone?: AbortSignal) => Promise<Answer>
  /** A recorded answer that fits after any words, and costs nothing. */
  withoutSarvam: (asked: Asked) => Answer
}

/**
 * Everyone who talks with the child, by the path the page asks them on. When today's answers are used up, or one visitor
 * asks too fast, they only have their recorded lines, so the story still ends well.
 */
export function createTalk(characters: Record<string, Character>, limit: Budget): RequestListener & { has: (path?: string) => boolean } {
  const isSlowEnough = speedLimit(ANSWERS_AT_ONCE, ANSWERS_PER_MINUTE)
  const listen: RequestListener = async (req, res) => {
    const reply = (status: number, body: object) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST') return reply(405, { error: 'post only' })
    if (!isOurPage(req)) return reply(403, { error: 'only for our own page' })
    const asked = readAsked(await readBody(req))
    if (!asked) return reply(400, { error: 'not a question' })

    const { answer, withoutSarvam } = characters[req.url!]
    const visitor = visitorOf(req)
    if (limit.isSpent(visitor) || !isSlowEnough(visitor)) return reply(200, withoutSarvam(asked))
    limit.spend(1, visitor)
    // The page hangs up when the child goes on talking.
    const gone = new AbortController()
    res.on('close', () => gone.abort())
    reply(200, await answer(asked, gone.signal))
  }
  return Object.assign(listen, { has: (path = '') => Object.hasOwn(characters, path) })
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

/** Gives nothing if the page asks for something we don't know. */
export function readAsked(body: string): Asked | undefined {
  try {
    const { said, asked, part = 1, turn, tries, language } = JSON.parse(body)
    const isText = (text: unknown) => typeof text === 'string' && text.trim() !== '' && text.length <= MOST_LETTERS
    const isCount = [1, 2].includes(part) && [1, 2, 3, 4].includes(turn) && [0, 1, 2].includes(tries)
    if (isText(said) && isText(asked) && isCount && LANGUAGES.includes(language)) return { said, asked, part, turn, tries, language }
  } catch {
    // Not JSON.
  }
}
