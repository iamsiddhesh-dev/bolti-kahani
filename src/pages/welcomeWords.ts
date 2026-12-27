import type { Words } from '../scenes/scene'

/** The storyteller says hello as soon as a language is picked, so the choice is heard and not only read. */
export const hello = { voice: 'welcome-hello', told: true, en: 'Hello! Let’s speak English in a story!' } satisfies Words
export const howOld = { voice: 'welcome-age', told: true, en: 'How old are you?' } satisfies Words
