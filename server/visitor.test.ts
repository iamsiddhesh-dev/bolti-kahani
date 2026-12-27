import type { IncomingMessage } from 'node:http'
import { expect, test } from 'vitest'
import { visitorOf } from './visitor.ts'

const from = (headers: Record<string, string>) => visitorOf({ headers } as unknown as IncomingMessage)

test('the address comes only from the header a visitor cannot fake', () => {
  expect(from({ 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': '1.2.3.4' })).toBe('203.0.113.7')
  expect(from({ 'x-forwarded-for': '1.2.3.4', 'true-client-ip': '1.2.3.4' })).toBeUndefined()
})

test.each([
  ['2001:db8:1:2:aaaa:bbbb:cccc:dddd', '2001:db8:1:2'],
  ['2001:0DB8:0001:0002::1', '2001:db8:1:2'],
  ['2001:db8::1', '2001:db8:0:0'],
  ['2001:db8:1:2::', '2001:db8:1:2'],
])('all long addresses of one phone are one visitor: %s', (address, visitor) => {
  expect(from({ 'cf-connecting-ip': address })).toBe(visitor)
})
