import type { Words } from '../scenes/scene'

/** Said when today's flower lands on the tail. */
export const FLOWER_OPENED = { voice: 'home-flower', told: true, en: 'You spoke, and a flower opened!' } satisfies Words
/** Before the browser's own question about the mic, which looks different on every phone. Its buttons for yes start with “Allow”. */
export const MIC_QUESTION = {
  voice: 'home-mic',
  told: true,
  en: 'A question about the mic is coming. Please tap “Allow”!',
} satisfies Words
export const TOMORROW = { voice: 'home-tomorrow', told: true, en: 'See you tomorrow!' } satisfies Words
