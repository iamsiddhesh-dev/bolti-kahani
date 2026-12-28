import { bn } from './bn'
import { gu } from './gu'
import { hi } from './hi'
import { kn } from './kn'
import { mr } from './mr'
import { or } from './or'
import { pa } from './pa'
import { ta } from './ta'
import { te } from './te'

/** Any text of the game, in English. It is also the key to find it in the other languages. */
export type English = keyof typeof hi
export type Translations = Record<English, string>

const TRANSLATIONS = { hi, mr, bn, ta, gu, te, kn, or, pa }
export type Language = keyof typeof TRANSLATIONS | 'en'

/** With the first letter a child learns in it, and its own name for itself. */
export const LANGUAGES: { code: Language; letter: string; name: string }[] = [
  { code: 'hi', letter: 'अ', name: 'हिंदी' },
  { code: 'mr', letter: 'म', name: 'मराठी' },
  { code: 'bn', letter: 'অ', name: 'বাংলা' },
  { code: 'ta', letter: 'அ', name: 'தமிழ்' },
  { code: 'gu', letter: 'અ', name: 'ગુજરાતી' },
  { code: 'te', letter: 'అ', name: 'తెలుగు' },
  { code: 'kn', letter: 'ಅ', name: 'ಕನ್ನಡ' },
  { code: 'or', letter: 'ଅ', name: 'ଓଡ଼ିଆ' },
  { code: 'pa', letter: 'ੳ', name: 'ਪੰਜਾਬੀ' },
  { code: 'en', letter: 'A', name: 'English' },
]

export const translate = (text: English, language: Language) =>
  language === 'en' ? text : TRANSLATIONS[language][text]
