import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { LANGUAGES } from '../languages'

test.each(LANGUAGES.filter(({ code }) => code !== 'en'))('the small font for the kites has every letter of $name', ({ letter, name }) => {
  const css = readFileSync('src/pages/language.css', 'utf8')
  for (const each of letter + name) expect(css).toContain(`U+${each.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`)
})
