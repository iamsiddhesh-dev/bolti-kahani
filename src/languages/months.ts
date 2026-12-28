import type { Language } from '.'

/** Browsers don't know the months in Odia, and in Punjabi they leave the name out. The week starts on Monday. */
const OURS: Partial<Record<Language, { months: string; week: string }>> = {
  or: {
    months: 'ଜାନୁଆରୀ ଫେବୃଆରୀ ମାର୍ଚ୍ଚ ଅପ୍ରେଲ ମଇ ଜୁନ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେମ୍ବର ଅକ୍ଟୋବର ନଭେମ୍ବର ଡିସେମ୍ବର',
    week: 'ସୋ ମ ବୁ ଗୁ ଶୁ ଶ ର',
  },
  pa: {
    months: 'ਜਨਵਰੀ ਫ਼ਰਵਰੀ ਮਾਰਚ ਅਪ੍ਰੈਲ ਮਈ ਜੂਨ ਜੁਲਾਈ ਅਗਸਤ ਸਤੰਬਰ ਅਕਤੂਬਰ ਨਵੰਬਰ ਦਸੰਬਰ',
    week: 'ਸੋ ਮੰ ਬੁੱ ਵੀ ਸ਼ੁੱ ਸ਼ ਐ',
  },
}

/** With 0 to 9 in every language, because the days below have them too. */
export function monthName(language: Language, month: Date) {
  const ours = OURS[language]?.months.split(' ')
  if (ours) return `${ours[month.getMonth()]} ${month.getFullYear()}`
  return new Intl.DateTimeFormat(`${language}-IN-u-nu-latn`, { month: 'long', year: 'numeric' }).format(month)
}

const MONDAY = Date.UTC(2026, 11, 28)
export function weekLetters(language: Language) {
  const ours = OURS[language]?.week.split(' ')
  if (ours) return ours
  const letter = new Intl.DateTimeFormat(`${language}-IN`, { weekday: 'narrow', timeZone: 'UTC' })
  return Array.from({ length: 7 }, (_, i) => letter.format(MONDAY + i * 86_400_000))
}
