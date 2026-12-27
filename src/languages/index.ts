import { bn } from './bn'
import { gu } from './gu'
import { hi } from './hi'
import { mr } from './mr'
import { ta } from './ta'

/** Any text of the game, in English. It is also the key to find it in the other languages. */
export type English = keyof typeof hi
export type Translations = Record<English, string>

const TRANSLATIONS = { hi, mr, bn, ta, gu }
export type Language = keyof typeof TRANSLATIONS | 'en'

/** With the first letter a child learns in it, and its own name for itself. */
export const LANGUAGES: { code: Language; letter: string; name: string }[] = [
  { code: 'hi', letter: 'अ', name: 'हिंदी' },
  { code: 'mr', letter: 'म', name: 'मराठी' },
  { code: 'bn', letter: 'অ', name: 'বাংলা' },
  { code: 'ta', letter: 'அ', name: 'தமிழ்' },
  { code: 'gu', letter: 'અ', name: 'ગુજરાતી' },
  { code: 'en', letter: 'A', name: 'English' },
]

export const translate = (text: English, language: Language) =>
  language === 'en' ? text : TRANSLATIONS[language][text]
