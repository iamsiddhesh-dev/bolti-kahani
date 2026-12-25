import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { createRelay } from './relay.ts'

// Read on every connection, so pasting the key needs no restart.
function getKey(): string {
  try {
    return parseEnv(readFileSync('.env', 'utf8')).SARVAM_API_KEY?.trim() ?? ''
  } catch {
    return ''
  }
}

const port = 8787
createRelay({
  getKey,
  allowedOrigins: ['http://localhost:5173', 'http://127.0.0.1:5173'],
}).listen(port, '127.0.0.1', () => {
  console.log(`speech relay on ${port}, key ${getKey() ? 'found' : 'missing: add it to .env'}`)
})
