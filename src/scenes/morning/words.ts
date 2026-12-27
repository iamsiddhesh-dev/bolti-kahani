import type { Line, Words } from '../scene'

/** Told so that every child knows what the story is and what to do. */
export const captions = {
  village: { voice: '1-village', told: true, en: 'This is a small village. And this is a boy.' },
  everyDay: { voice: '1-every-day', told: true, en: 'Every day, he takes his sheep up the hill.' },
  you: { voice: '1-you', told: true, en: 'Today, you are the boy! When you speak, the story moves.' },
  far: { voice: '1-start', told: true, en: 'The sheep went too far. Please call them!' },
  after: { voice: '1-after', told: true, en: 'Here they come! Even the sleepy one.' },
  alone: { voice: '1-alone', told: true, en: 'All day, only sheep. No friends. No games.' },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '1-line',
  before: [captions.far],
  en: 'Come here!',
  stuck: { voice: '1-stuck', told: true, en: 'The sheep are still eating. Let’s call again.' },
}
