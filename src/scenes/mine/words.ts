import type { Line, Words } from '../scene'

export const captions = {
  ask: { voice: 'w5-ask', en: '“Then is this one yours?”' },
  old: { voice: 'w5-old', told: true, en: 'That is his old axe! Please tell her!' },
  gold: { voice: 'w5-gold', en: '“The gold axe was not yours, and you said no.”' },
  silver: { voice: 'w5-silver', en: '“The silver axe was not yours, and you said no again.”' },
  // The fairy speaks English, so the narrator says why in the child's own language.
  noLie: { voice: 'w5-no-lie', told: true, en: 'He could say yes and take the gold axe. But he did not lie!' },
  honest: { voice: 'w5-honest', en: '“You are honest! So I give you all three!”' },
  happy: { voice: 'w5-happy', told: true, en: 'He told the truth, so the fairy gave him all three. He went home very happy!' },
  // The same words as at the end of the wolf story.
  bye: { voice: '6-end', told: true, en: 'You told this story in English! Well done!' },
} satisfies Record<string, Words>

export const line: Line = {
  voice: 'w5-line',
  before: [captions.old],
  en: 'Yes, that is mine!',
  stuck: { voice: 'w3-stuck', told: true, en: 'She is waiting. Let’s tell her.' },
}
