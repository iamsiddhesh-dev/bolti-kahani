import type { Line, Words } from '../scene'

export const captions = {
  ask: { voice: '3-where', en: '“Where is the wolf?”' },
  truth: { voice: '3-start', told: true, en: 'Uh-oh! Please tell them the truth.' },
  ran: { voice: '3-ran', en: '“A joke? I ran all the way!”' },
  tea: { voice: '3-tea', en: '“And my tea is cold now!”' },
  leave: { voice: '3-after', told: true, en: 'They were not happy. They all went home.' },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '3-line',
  before: [captions.truth],
  en: 'It was a joke.',
  stuck: { voice: '3-stuck', told: true, en: 'They are waiting. Let’s tell them.' },
}
