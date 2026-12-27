import type { Line, Words } from '../scene'

export const captions = {
  start: { voice: '4-start', told: true, en: 'Look! Now there is a real wolf! Please call the village!' },
  ask: { voice: '4-wolf', en: '“Is it a wolf?”' },
  joke: { voice: '4-joke', en: '“No, no. It is a joke again.”' },
  quiet: {
    voice: '4-after',
    told: true,
    en: 'You called so well! But nobody came. They thought it was a joke.',
  },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '4-line',
  before: [captions.start],
  en: 'Help! Help!',
  stuck: { voice: '4-stuck', told: true, en: 'This wolf is very slow. We have time. Let’s call again.' },
}
