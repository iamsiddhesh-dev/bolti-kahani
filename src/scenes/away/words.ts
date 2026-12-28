import type { Line, Words } from '../scene'

export const captions = {
  start: { voice: '6-start', told: true, en: 'Now the boy is not alone. Please tell the wolf to go!' },
  gone: { voice: '6-gone', en: '“The wolf is gone!”' },
  well: { voice: '6-well', en: '“Well done!”' },
  tea: { voice: '6-tea', en: '“Can I drink my tea now?”' },
  safe: {
    voice: '6-after',
    told: true,
    en: 'The sheep were safe. And from that day, the boy told the truth.',
  },
  bye: { voice: '6-end', told: true, en: 'You told this story in English! Well done!' },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '6-line',
  before: [captions.start],
  en: 'Go away, wolf!',
  stuck: { voice: '6-stuck', told: true, en: 'The wolf is thinking. Let’s tell him again.' },
}
