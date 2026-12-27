import type { Line, Words } from '../scene'

export const captions = {
  intro: { voice: '2-start', told: true, en: 'The boy was bored.' },
  idea: { voice: '2-trick', told: true, en: '“I will play a trick!”' },
  coming: { voice: '2-coming', en: '“We are coming!”' },
  wolf: { voice: '2-after', told: true, en: 'There was no wolf. But someone heard him…' },
} satisfies Record<string, Words>

export const laugh = '2-laugh'

export const line: Line = {
  voice: '2-line',
  before: [captions.intro, captions.idea],
  en: 'Wolf! Wolf!',
  stuck: { voice: '2-stuck', told: true, en: 'Take a big breath. Let’s try again.' },
}
