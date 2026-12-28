import { useLanguage } from '../progress'
import { meaningOf, type Words } from '../scenes/scene'
import { Panel } from './kit'

/** Longer words than this get smaller letters, or a small phone would show only the sheet. */
const MOST_LETTERS = 58

/** What is being said comes first and big, and what it means under it. */
export function Caption(words: Words) {
  const language = useLanguage()
  const meaning = language === 'en' ? '' : meaningOf(words, language)
  const english = { lang: 'en', text: words.en }
  const own = { lang: language, text: meaning }
  const [first, second] = !meaning ? [english] : words.told ? [own, english] : [english, own]
  const isLong = Math.max(words.en.length, meaning.length) > MOST_LETTERS
  return (
    <Panel className="sheet">
      <div className={`told ${isLong ? 'is-long' : ''}`}>
        <b lang={first.lang}>{first.text}</b>
        {second && <span lang={second.lang}>{second.text}</span>}
      </div>
    </Panel>
  )
}
