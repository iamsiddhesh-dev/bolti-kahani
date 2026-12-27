import type { Language } from '../languages'
import { useProgress } from '../progress'
import type { Words } from '../scenes/scene'

/** Asked in the language we guess from the phone. */
export const ask = { voice: 'welcome-ask', told: true, en: 'Which language do you speak at home?' } satisfies Words
/** The storyteller says hello as soon as a language is picked, so the choice is heard and not only read. */
export const hello = { voice: 'welcome-hello', told: true, en: 'Hello! Let’s speak English in a story!' } satisfies Words

/** The name of a language, said in that language, so a child who can't read finds their own. */
export const nameVoice = (language: Language) => `${language}/${useProgress.getState().narrator}/welcome-name`
