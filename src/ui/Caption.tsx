import { useLanguage } from '../progress'
import { meaningOf, type Words } from '../scenes/scene'

/** What is being said comes first and big, and what it means under it. */
export function Caption(words: Words) {
  const language = useLanguage()
  const english = <p key="en" lang="en">{words.en}</p>
  const meaning = language !== 'en' && meaningOf(words, language)
  if (!meaning) return <div className="caption">{english}</div>
  const own = <p key="own" lang={language}>{meaning}</p>
  return <div className="caption">{words.told ? [own, english] : [english, own]}</div>
}
