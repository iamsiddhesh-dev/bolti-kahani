import type { Line, Words } from '../scene'

export const captions = {
  start: { voice: 'w1-start', told: true, en: 'This is a woodcutter. Every day, he cuts wood by the water.' },
  you: { voice: 'w1-you', told: true, en: 'Today, you are the woodcutter!' },
  fell: { voice: 'w1-fell', told: true, en: 'Oh no! His axe fell into the water!' },
  deep: { voice: 'w1-deep', told: true, en: 'The water is deep, so he does not go in. Please call for help!' },
  fairy: { voice: 'w1-fairy', told: true, en: 'Look! A water fairy! She wants to help.' },
} satisfies Record<string, Words>

export const line: Line = {
  voice: 'w1-line',
  before: [captions.deep],
  en: 'Please help me!',
  stuck: { voice: 'w1-stuck', told: true, en: 'Maybe nobody heard. Let’s call again.' },
}
