import type { Line, Words } from '../scene'
import { line as goldLine } from '../gold/words'

export const captions = {
  ask: { voice: 'w4-ask', en: '“And this silver one?”' },
} satisfies Record<string, Words>

export const line: Line = { ...goldLine, before: [captions.ask], isKnown: true }
