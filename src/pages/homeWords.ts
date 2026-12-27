import type { Words } from '../scenes/scene'

/** Said when today's flower lands on the tail. */
export const FLOWER_OPENED = { voice: 'home-flower', told: true, en: 'You spoke, and a flower opened!' } satisfies Words
/** Before the browser's own question about the mic, which is in small English words. */
export const MIC_QUESTION = {
  voice: 'home-mic',
  told: true,
  en: 'The mic lets the story hear you. When it asks, please tap “Allow”!',
} satisfies Words
export const TOMORROW = { voice: 'home-tomorrow', told: true, en: 'See you tomorrow!' } satisfies Words
