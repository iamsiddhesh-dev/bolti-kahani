import type { Line, Words } from '../scene'

export const captions = {
  ask: { voice: 'w5-ask', en: '“Then is this one yours?”' },
  old: { voice: 'w5-old', told: true, en: 'That is his old axe! Please tell her!' },
  truth: { voice: 'w5-truth', en: '“You told the truth. Take all three!”' },
  home: { voice: 'w5-home', told: true, en: 'He told the truth, so he went home with three axes.' },
  // The same words as at the end of the wolf story.
  bye: { voice: '6-end', told: true, en: 'You told this story in English! Well done!' },
} satisfies Record<string, Words>

export const line: Line = {
  voice: 'w5-line',
  before: [captions.old],
  en: 'Yes, that is mine!',
  stuck: { voice: 'w3-stuck', told: true, en: 'She is waiting. Let’s tell her.' },
}
