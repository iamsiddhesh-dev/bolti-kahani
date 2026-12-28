import type { Line, Words } from '../scene'

export const captions = {
  ask: { voice: 'w3-ask', en: '“Is this your axe?”' },
  gold: { voice: 'w3-gold', told: true, en: 'It is gold! But it is not his. Please tell her the truth.' },
} satisfies Record<string, Words>

export const line: Line = {
  voice: 'w3-line',
  before: [captions.gold],
  en: 'No, it is not mine.',
  stuck: { voice: 'w3-stuck', told: true, en: 'She is waiting. Let’s tell her.' },
  afterYes: { voice: 'w3-shiny', en: '“Look again! Is your axe so shiny?”' },
}
