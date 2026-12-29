import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { titleOf } from './title'

test('the first screen has the title that search and shared links show', () => {
  const page = readFileSync('index.html', 'utf8')
  const title = titleOf({ screen: 'home', page: 'open' })
  expect(page).toContain(`<title>${title}</title>`)
  expect(page).toContain(`property="og:title" content="${title}"`)
})

test('a page has its own name first, and a story has the name of the story', () => {
  expect(titleOf({ screen: 'home', page: 'home' })).toBe('Talking Tales')
  expect(titleOf({ screen: 'home', page: 'flowers' })).toBe('My flowers · Talking Tales')
  expect(titleOf({ screen: 'shout', page: 'home' })).toBe('The Boy Who Cried Wolf · Talking Tales')
  expect(titleOf({ screen: 'tell', page: 'home' })).toBe('The Honest Woodcutter · Talking Tales')
})
