import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import sirv from 'sirv'
import { dailyBudget, dailyLimit } from './budget.ts'
import { createFairy } from './fairy.ts'
import { notFound } from './notFound.ts'
import { createRelay } from './relay.ts'
import { createTalk } from './talk.ts'
import { createVillager } from './villager.ts'

// Read on every connection, so pasting the key needs no restart.
function getKey(): string {
  if (process.env.SARVAM_API_KEY) return process.env.SARVAM_API_KEY.trim()
  try {
    return parseEnv(readFileSync('.env', 'utf8')).SARVAM_API_KEY?.trim() ?? ''
  } catch {
    return ''
  }
}

/** The built game. While developing, Vite serves the page instead. */
function builtSite() {
  if (!existsSync('dist')) return undefined
  return sirv('dist', {
    onNoMatch: notFound(readFileSync('dist/404.html')),
    setHeaders(res, path) {
      // These file names change when the files do, so browsers can keep them.
      if (path.startsWith('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    },
  })
}

const port = Number(process.env.PORT ?? 8787)
const host = process.env.PORT ? '0.0.0.0' : '127.0.0.1' // a web host always sets PORT
const minutes = Number(process.env.SPEECH_MINUTES_PER_DAY ?? 60)
const answers = Number(process.env.ANSWERS_PER_DAY ?? 300)
const talk = createTalk({ '/villager': createVillager({ getKey }), '/fairy': createFairy({ getKey }) }, dailyLimit(answers))

createRelay({ getKey, budget: dailyBudget(minutes), site: builtSite(), talk }).listen(port, host, () => {
  const key = getKey() ? 'found' : 'missing: add it to .env'
  console.log(`listening on ${port}, ${minutes} minutes of speech and ${answers} answers a day, key ${key}`)
})
