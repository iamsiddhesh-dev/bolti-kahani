import { TRANSLATIONS, translate, type English } from '../../languages'
import { pickedLanguage } from '../../progress'

// The page for a wrong link. Its words stand in 404.html in English, and here they change to the language of the child.
const language = pickedLanguage()
const isText = (text: string): text is English => text in TRANSLATIONS.hi
for (const words of document.querySelectorAll<HTMLElement>('.t')) {
  const { textContent: text } = words
  if (!isText(text)) throw new Error(`no translation for ${text}`)
  words.textContent = translate(text, language)
  words.lang = language
}
