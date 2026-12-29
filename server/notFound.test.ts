import { expect, test } from 'vitest'
import { wantsPage } from './notFound.ts'

const BROWSER = 'text/html,application/xhtml+xml,*/*;q=0.8'
const asks = (url: string, accept = BROWSER, method = 'GET') => wantsPage({ method, url, headers: { accept } })

test.each(['/abc', '/stories/', '/a/b?from=x.mp3', '/index2.html'])('a person who opens %s sees the page', (url) => {
  expect(asks(url)).toBe(true)
})

test.each(['/voices/hi/calm/x.mp3', '/social.jpg', '/assets/old.js?v=2'])('the missing file %s gets no page', (url) => {
  expect(asks(url)).toBe(false)
})

test('what the game itself asks for gets no page', () => {
  expect(asks('/abc', '*/*')).toBe(false)
  expect(asks('/abc', BROWSER, 'POST')).toBe(false)
})
