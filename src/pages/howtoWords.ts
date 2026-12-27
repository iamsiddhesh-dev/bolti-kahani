import type { Words } from '../scenes/scene'

// They tell what will happen in the story. Nobody should think they have to speak now.
export const listen = { voice: 'howto-listen', told: true, en: 'First, you listen to the story.' } satisfies Words
export const speak = {
  voice: 'howto-speak',
  told: true,
  en: 'In the story, when the flower opens, you can speak in English.',
} satisfies Words
export const move = { voice: 'howto-move', told: true, en: 'Your words will move the story!' } satisfies Words
