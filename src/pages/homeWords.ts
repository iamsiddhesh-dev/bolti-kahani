import type { Words } from '../scenes/scene'

/** Said when today's flower lands on the tail. */
export const FLOWER_OPENED = { voice: 'home-flower', told: true, en: 'You spoke, and a flower opened!' } satisfies Words
/** Before the browser's own question about the mic, which looks different on every phone. Its buttons for yes start with “Allow”. */
export const MIC_QUESTION = {
  voice: 'home-mic',
  told: true,
  en: 'A question about the mic is coming. Please tap “Allow”!',
} satisfies Words
export const NEXT_STORY = { voice: 'home-next', told: true, en: 'See you in the next story!' } satisfies Words
/** Asked when the child taps Home in the middle of a story. */
export const STOP_QUESTION = { voice: 'home-stop', told: true, en: 'Do you want to stop the story?' } satisfies Words
