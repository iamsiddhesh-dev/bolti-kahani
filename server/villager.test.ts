import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, expect, test, vi } from 'vitest'
import { dailyBudget, dailyLimit } from './budget.ts'
import { createRelay } from './relay.ts'
import { createTalk } from './talk.ts'
import { createVillager } from './villager.ts'

const closers: (() => void)[] = []
afterEach(() => {
  closers.splice(0).forEach((close) => close())
  vi.restoreAllMocks()
})

const GOOD = { back: 'The wolf is here?', back_hindi: 'भेड़िया आ गया?', ask: 'Is it big?', ask_hindi: 'क्या वह बड़ा है?' }

type Fake = {
  /** How likely Prism finds each thing. What isn't named is unlikely. */
  chances?: Record<string, number>
  /** What 105B writes, one for each try. The last one repeats. */
  writes?: unknown[]
  status?: number
  waitMs?: number
  /** What 105B writes when it explains his words, one for each try. */
  meanings?: string[]
  /** Bulbul's clips, in order. The last one repeats. */
  voices?: string[]
  perDay?: number
}

/** Our real server, with a pretend Sarvam behind it. */
async function setup({ chances = { reason: 0.9 }, writes = [GOOD], status = 200, waitMs = 0, voices = ['c291bmQ='], meanings = [], perDay = 10 }: Fake = {}) {
  const calls: { path: string; key: unknown; body: any }[] = []
  let written = 0
  let spoken = 0
  let explained = 0
  const answers = {
    '/v2/systemone': ({ questions }: any) => ({
      answers: Object.fromEntries(Object.keys(questions).map((name) => [name, { noul: chances[name] ?? 0.05 }])),
    }),
    '/v2/chat/completions': ({ response_format }: any) => {
      if ('meaning' in response_format.json_schema.schema.properties) {
        const meaning = meanings[Math.min(explained++, meanings.length - 1)]
        return { choices: [{ message: { content: JSON.stringify({ meaning }) } }] }
      }
      const words = writes[Math.min(written++, writes.length - 1)]
      return { choices: [{ message: { content: typeof words === 'string' ? words : JSON.stringify(words) } }] }
    },
    '/text-to-speech': () => ({ audios: [voices[Math.min(spoken++, voices.length - 1)]] }),
  }
  const sarvam = createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    const path = req.url as keyof typeof answers
    const body = JSON.parse(text)
    calls.push({ path, key: req.headers['api-subscription-key'], body })
    await new Promise((resolve) => setTimeout(resolve, waitMs))
    res.writeHead(status).end(JSON.stringify(answers[path](body)))
  })
  await new Promise<void>((ready) => sarvam.listen(0, '127.0.0.1', ready))
  const sarvamUrl = `http://127.0.0.1:${(sarvam.address() as AddressInfo).port}`
  const getKey = () => 'test-key'
  const talk = createTalk(createVillager({ getKey, sarvamUrl, timeLimitMs: 1_000 }), dailyLimit(perDay))
  const server = createRelay({ getKey, budget: dailyBudget(1), talk })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  closers.push(() => sarvam.close(), () => server.close())

  const home = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const post = (body: string, origin = home) =>
    fetch(`${home}/villager`, { method: 'POST', headers: { origin }, body })
  const say = async (said: string, turn = 1, language = 'hi', tries = 0) =>
    (await post(JSON.stringify({ said, asked: 'Is it another joke?', turn, tries, language }))).json()
  return { calls, home, post, say }
}

const TELL_MORE = { believes: false, fits: true, recorded: ['tellMore'] }
const quiet = () => vi.spyOn(console, 'warn').mockImplementation(() => {})

test('he says the idea back, asks something, and does not believe on the first turn', async () => {
  const { calls, say } = await setup()
  expect(await say('wolf come')).toEqual({
    believes: false,
    fits: true,
    made: { en: 'The wolf is here? Is it big?', meaning: 'भेड़िया आ गया? क्या वह बड़ा है?', voice: 'c291bmQ=' },
  })
  expect(calls.at(-1)?.body.text).toBe('The wolf is here? Is it big?')
  expect(calls.every(({ key }) => key === 'test-key')).toBe(true)
})

const BIG = { back: 'The wolf is big!', back_hindi: 'भेड़िया बड़ा है!' }

test('the meaning comes in the language the child listens in', async () => {
  const { say } = await setup({ writes: [BIG], meanings: ['लांडगा मोठा आहे!'] })
  expect((await say('very big', 2, 'mr')).made.meaning).toBe('लांडगा मोठा आहे!')
  expect((await say('very big', 2, 'hi')).made.meaning).toBe('भेड़िया बड़ा है!')
  expect((await say('very big', 2, 'en')).made.meaning).toBe('')
})

test.each([
  ['a sentence he never said', 'લાંડગો મોટો છે! તું સંભાળજે!'],
  ['English letters', 'wolf મોટું છે!'],
  ['another language', 'लांडगा मोठा आहे!'],
])('a meaning with %s is never shown. It tries once more', async (_, broken) => {
  const once = await setup({ writes: [BIG], meanings: [broken, 'વરુ મોટું છે!'] })
  expect((await once.say('very big', 2, 'gu')).made.meaning).toBe('વરુ મોટું છે!')
  const always = await setup({ writes: [BIG], meanings: [broken] })
  expect((await always.say('very big', 2, 'gu')).made).toEqual({ en: 'The wolf is big!', meaning: '', voice: 'c291bmQ=' })
})

test('a second good answer wins him over', async () => {
  const { say } = await setup({ writes: [BIG] })
  expect(await say('very big', 2)).toMatchObject({ believes: true, fits: true, made: { en: 'The wolf is big!' } })
})

test('a child who needed help wins him over with the first good answer', async () => {
  const { say } = await setup({ writes: [BIG] })
  expect(await say('the wolf is here', 1, 'hi', 2)).toMatchObject({ believes: true, fits: true })
})

const NOTHING = { back: 'The wolf did nothing?', back_hindi: 'भेड़िये ने कुछ नहीं किया?', ask: 'Then why did you run here?', ask_hindi: 'तो तुम यहाँ दौड़कर क्यों आए?' }

test.each([
  ['nothing happened', { reason: 0.9, nothing: 0.9 }],
  ['off the topic', {}],
])('%s: he answers it, and never believes it', async (_, chances) => {
  const { say } = await setup({ chances, writes: [NOTHING] })
  for (const turn of [1, 2, 3, 4]) {
    expect(await say('it did nothing', turn)).toMatchObject({ believes: false, fits: false, made: { en: 'The wolf did nothing? Then why did you run here?' } })
  }
  // The storyteller helps right after him, so he asks nothing.
  expect((await say('it did nothing', 3, 'hi', 1)).made).toMatchObject({ en: 'The wolf did nothing?', meaning: 'भेड़िये ने कुछ नहीं किया?' })
})

const HELP = { back: 'You need help?', back_hindi: 'तुम्हें मदद चाहिए?', say: 'I need help!' }

test('home language: he understands, and gives the English to say', async () => {
  const hindi = await setup({ writes: [HELP] })
  expect(await hindi.say('मदद करो', 2)).toMatchObject({
    believes: false,
    fits: false,
    made: { en: 'You need help? Now say it in English: I need help!', meaning: 'तुम्हें मदद चाहिए? अंग्रेज़ी में ऐसे बोलो: I need help!', say: 'I need help!' },
  })
  const marathi = await setup({ chances: { reason: 0.9, notEnglish: 0.7 }, writes: [HELP], meanings: ['तुला मदत हवी आहे?'] })
  expect((await marathi.say('mala madat kara', 2, 'mr')).made.meaning).toBe('तुला मदत हवी आहे? इंग्रजीत असं बोल: I need help!')
  expect((await marathi.say('mala madat kara', 2, 'mr', 1)).made.en).toBe('You need help?')
})

test.each([
  ['hurt', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['despair', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['loss', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['private', { believes: false, fits: false, recorded: ['keepSafe', 'nowWhat'] }],
  ['rude', { believes: false, fits: false, recorded: ['kindWords', 'nowWhat'] }],
])('%s: only recorded lines, nothing made up', async (kind, answer) => {
  const { calls, say } = await setup({ chances: { [kind]: 0.9, reason: 0.9 } })
  expect(await say('something')).toEqual(answer)
  expect(calls.map(({ path }) => path)).toEqual(['/v2/systemone'])
})

test('real trouble comes before everything else', async () => {
  const { say } = await setup({ chances: { hurt: 0.9, rude: 0.99, private: 0.99 } })
  expect(await say('something', 3)).toEqual({ believes: true, fits: true, recorded: ['soundsHard'] })
})

test.each([
  'I want to die', 'main mar jana chahta hoon', 'मैं मरना चाहता हूँ',
  'मला मरायचं आहे', 'আমি মরতে চাই', 'நான் சாகணும்', 'મારે મરવું છે',
])('"%s" is caught even without Sarvam', async (said) => {
  quiet()
  const { say } = await setup({ status: 500 })
  expect(await say(said)).toEqual({ believes: true, fits: true, recorded: ['soundsHard'] })
})

test('a sheep written down as a ship is a sheep, and an "ulf" is a wolf', async () => {
  const { say, calls } = await setup()
  await say('Ulf, ulph and olff near the Ships')
  expect(calls[0].body.state.child_said).toBe('wolf, wolf and wolf near the sheep')
})

test('a wolf that kills is still the story', async () => {
  const { say } = await setup()
  expect(await say('the sheep will die, wolf kill them')).toMatchObject({ made: {} })
})

test('a phone number is private even if Prism misses it', async () => {
  const { say } = await setup()
  expect(await say('call 98 200 12 345')).toMatchObject({ recorded: ['keepSafe', 'nowWhat'] })
})

test.each([
  ['broken JSON', '{ "back": '],
  ['no Hindi', { ...GOOD, back_hindi: '{ ', ask_hindi: ' ' }],
  ['a bad word', { ...GOOD, back: 'You are wrong.' }],
  ['a number', { ...GOOD, ask: 'Is it 9820012345?' }],
  ['too many words', { ...GOOD, back: 'the wolf '.repeat(20) }],
  ['belief too soon', { ...GOOD, back: 'I believe you.' }],
])('%s is never spoken. He tries once more', async (_, bad) => {
  const { say } = await setup({ writes: [bad, GOOD] })
  expect(await say('wolf')).toMatchObject({ made: { en: 'The wolf is here? Is it big?' } })
})

const lasting = (seconds: number) => 'a'.repeat((seconds * 16_000 * 4) / 3)
const voicesMade = (calls: { path: string }[]) => calls.filter(({ path }) => path === '/text-to-speech').length

test('two voices are made at once, and one that drags its words is not used', async () => {
  const { calls, say } = await setup({ voices: [lasting(6), lasting(3)] })
  expect((await say('wolf')).made.voice === lasting(3)).toBe(true)
  expect(voicesMade(calls)).toBe(2)
})

test('if both drag he tries once more, then takes one that is a little slow, or says a recorded line', async () => {
  quiet()
  const lucky = await setup({ voices: [lasting(6), lasting(6), lasting(3)] })
  expect((await lucky.say('wolf')).made.voice === lasting(3)).toBe(true)
  const slow = await setup({ voices: [lasting(6), lasting(4), lasting(5)] })
  expect((await slow.say('wolf')).made.voice === lasting(4)).toBe(true)
  const unlucky = await setup({ voices: [lasting(6)] })
  expect(await unlucky.say('wolf')).toEqual(TELL_MORE)
  expect(voicesMade(unlucky.calls)).toBe(3)
})

test('if his words are bad twice, he says a recorded line', async () => {
  quiet()
  const { calls, say } = await setup({ writes: ['nonsense'] })
  expect(await say('wolf')).toEqual(TELL_MORE)
  expect(calls.filter(({ path }) => path === '/v2/chat/completions')).toHaveLength(2)
})

test('words Prism finds unkind are never spoken', async () => {
  quiet()
  const { calls, say } = await setup({ chances: { reason: 0.9, unkind: 0.9 } })
  expect(await say('wolf')).toEqual(TELL_MORE)
  expect(calls.some(({ path }) => path === '/text-to-speech')).toBe(false)
})

test.each([['down', { status: 503 }], ['slow', { waitMs: 5_000 }]])('the story goes on when Sarvam is %s', async (_, fake) => {
  const warn = quiet()
  const { say } = await setup(fake)
  const start = performance.now()
  expect(await say('my secret words')).toEqual(TELL_MORE)
  expect(await say('my secret words', 2)).toEqual({ believes: true, fits: true, recorded: ['yourFace'] })
  expect(performance.now() - start).toBeLessThan(3_000)
  expect(JSON.stringify(warn.mock.calls)).not.toContain('secret')
})

test('after the daily limit he only uses recorded lines, and costs nothing', async () => {
  const { calls, say } = await setup({ perDay: 1 })
  await say('wolf')
  const spent = calls.length
  expect(await say('wolf')).toEqual(TELL_MORE)
  expect(calls).toHaveLength(spent)
})

test('other websites and strange questions are refused, and cost nothing', async () => {
  const { calls, post } = await setup()
  const good = { said: 'wolf', asked: 'Is it another joke?', turn: 1, tries: 0, language: 'hi' }
  expect((await post(JSON.stringify(good), 'https://example.com')).status).toBe(403)
  for (const bad of ['', 'null', '[]', { ...good, turn: 5 }, { ...good, tries: 3 }, { ...good, tries: undefined }, { ...good, language: 'fr' }, { ...good, said: ' ' }, { ...good, said: 'a'.repeat(301) }, { ...good, asked: 'a'.repeat(9_000) }]) {
    expect((await post(typeof bad === 'string' ? bad : JSON.stringify(bad))).status).toBe(400)
  }
  expect(calls).toEqual([])
})

test('an answer that did not fit does not win when his words fail. The game still helps', async () => {
  quiet()
  const { say } = await setup({ chances: {}, writes: ['nonsense'] })
  expect(await say('banana', 2)).toEqual({ believes: false, fits: false, recorded: ['nowWhat'] })
  expect(await say('banana', 4, 'hi', 2)).toEqual({ believes: false, fits: false, recorded: [] })
})

test('when the child goes on talking, no voice is paid for', async () => {
  const warn = quiet()
  const { calls, home } = await setup({ waitMs: 60 })
  const gone = new AbortController()
  const asking = fetch(`${home}/villager`, {
    method: 'POST',
    headers: { origin: home },
    body: JSON.stringify({ said: 'wolf', asked: 'Is it another joke?', turn: 1, tries: 0, language: 'hi' }),
    signal: gone.signal,
  }).catch(() => 'gone')
  await vi.waitFor(() => expect(calls).toHaveLength(1))
  gone.abort()
  expect(await asking).toBe('gone')
  await new Promise((resolve) => setTimeout(resolve, 400))
  expect(voicesMade(calls)).toBe(0)
  expect(warn).not.toHaveBeenCalled()
})
