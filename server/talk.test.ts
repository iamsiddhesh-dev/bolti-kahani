import type { AddressInfo } from 'node:net'
import { afterEach, expect, test } from 'vitest'
import { dailyBudget, dailyLimit } from './budget.ts'
import { createRelay } from './relay.ts'
import { createTalk } from './talk.ts'

const closers: (() => void)[] = []
afterEach(() => closers.splice(0).forEach((close) => close()))

const HIS = { believes: true, fits: true, made: { en: 'I believe you!', meaning: '', voice: '' } }
const READY = { believes: true, fits: true, recorded: ['yourFace'] }

async function setup({ perDay = 1000 } = {}) {
  let asked = 0
  const talk = createTalk({ '/villager': { answer: async () => (asked++, HIS), withoutSarvam: () => READY } }, dailyLimit(perDay))
  const server = createRelay({ getKey: () => 'key', budget: dailyBudget(1), talk })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  closers.push(() => server.close())
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const body = JSON.stringify({ said: 'The wolf is here!', asked: 'A wolf?', turn: 2, tries: 0, language: 'hi' })
  const ask = async (visitor?: string) => {
    const headers = { Origin: url, ...(visitor && { 'CF-Connecting-IP': visitor }) }
    const response = await fetch(`${url}/villager`, { method: 'POST', headers, body })
    return { status: response.status, answer: await response.json() }
  }
  return { ask, asked: () => asked }
}
const many = <T>(count: number, act: () => Promise<T>) => Promise.all(Array.from({ length: count }, act))

test('a visitor who asks too fast gets his ready-made lines, and the story goes on', async () => {
  const { ask, asked } = await setup()
  const all = await many(90, () => ask('203.0.113.7'))
  expect(all.every(({ status, answer }) => status === 200 && answer.believes)).toBe(true)
  expect(all.filter(({ answer }) => answer.recorded).length).toBeGreaterThan(25)
  expect(asked()).toBeGreaterThanOrEqual(60)
  expect((await ask('203.0.113.8')).answer).toEqual(HIS)
})

test('one visitor cannot use up all answers of the day', async () => {
  const { ask, asked } = await setup({ perDay: 20 })
  await many(30, () => ask('203.0.113.7'))
  expect(asked()).toBe(15)
  expect((await ask('203.0.113.8')).answer).toEqual(HIS)
})

test('a whole class behind one address asks at the same moment', async () => {
  const { ask } = await setup()
  const all = await many(40, () => ask('203.0.113.7'))
  expect(all.every(({ answer }) => answer.made)).toBe(true)
})
