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

const GOOD = { back: 'The wolf is here?', back_hindi: 'भेड़िया आ गया?', ask: 'How big is it?', ask_hindi: 'वह कितना बड़ा है?' }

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
async function setup({ chances = { wolf: 0.9 }, writes = [GOOD], status = 200, waitMs = 0, voices = ['c291bmQ='], meanings = [], perDay = 10 }: Fake = {}) {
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
  const talk = createTalk({ '/villager': createVillager({ getKey, sarvamUrl, timeLimitMs: 1_000 }) }, dailyLimit(perDay))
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
    made: { en: 'The wolf is here? How big is it?', meaning: 'भेड़िया आ गया? वह कितना बड़ा है?', voice: 'c291bmQ=' },
  })
  expect(calls.at(-1)?.body.text).toBe('The wolf is here? How big is it?')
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

test('what the child has to say is about their own sheep', async () => {
  const { say } = await setup({ writes: [{ ...HELP, say: 'Your sheep are in danger!' }] })
  expect((await say('मेरी भेड़ें ख़तरे में हैं')).made.say).toBe('My sheep are in danger!')
})

test('a question that leaves the story is swapped for one that leads back', async () => {
  const { say } = await setup({ chances: {}, writes: [{ back: 'You are hungry?', back_hindi: 'तुम्हें भूख लगी है?', ask: 'Where is your food?', ask_hindi: 'तुम्हारा खाना कहाँ है?' }] })
  expect((await say('bhook lagi hai')).made).toMatchObject({ en: 'You are hungry? But why did you run here?', meaning: 'तुम्हें भूख लगी है? पर तुम यहाँ दौड़कर क्यों आए?' })
})

test('after a good answer, any answer to his question is enough', async () => {
  const { say } = await setup({ chances: { reply: 0.9 }, writes: [BIG] })
  expect(await say('five', 2)).toMatchObject({ believes: true })
  expect(await say('five', 2, 'hi', 1)).toMatchObject({ believes: false, fits: false })
})

test('“it is true” counts only when the English words say it', async () => {
  const { say } = await setup({ chances: { truth: 0.9 }, writes: [NOTHING, BIG] })
  expect(await say('I like cricket')).toMatchObject({ fits: false, made: { meaning: 'भेड़िये ने कुछ नहीं किया? तो तुम यहाँ दौड़कर क्यों आए?' } })
  for (const said of ['it is not a joke', 'No!', 'I am telling the truth', 'I am not lying']) expect(await say(said, 2)).toMatchObject({ fits: true })
})

test.each([
  ['mr', 'Dadaji landga aala.', 'wolf aala.'],
  ['mr', 'landga mendhya khato', 'wolf sheep khato'],
  ['hi', 'bhediya bhed ko kha gaya', 'wolf sheep ko kha gaya'],
  ['bn', 'nekre bhera khabe', 'wolf sheep khabe'],
  ['ta', 'onaai vandhuduchu', 'wolf vandhuduchu'],
  ['gu', 'varu aavyu', 'wolf aavyu'],
  ['te', 'thodelu vachindi, gorrelu', 'wolf vachindi, sheep'],
  ['kn', 'thola bantu, kurigalu', 'wolf bantu, sheep'],
  ['or', 'gadhia asila, mendha', 'wolf asila, sheep'],
  ['pa', 'baghiar aa gaya, bhedan', 'wolf aa gaya, sheep'],
])('%s: "%s" is home language, and Sarvam knows it is about a wolf', async (language, said, sent) => {
  const { calls, say } = await setup({ writes: [HELP], meanings: ['तुला?'] })
  expect(await say(said, 2, language)).toMatchObject({ fits: false, made: { say: 'I need help!' } })
  expect(calls[0].body.state.child_said).toBe(sent)
})

test.each(['ulf', 'Ulph', 'olff', 'Alfolf', 'wol', 'wulf', 'ulfs', 'volf', 'ulfinder'])('he never says "%s"', async (broken) => {
  const said = await setup()
  await said.say(`I saw the ${broken} jungle`)
  expect(said.calls[0].body.state.child_said).toMatch(/^I saw the wolf( in the)? jungle$/i)
  const doubts = await setup({ writes: [{ back: `The ${broken} is here?`, back_hindi: 'उल्फ़ आ गया?', ask: `Where is the ${broken}?`, ask_hindi: 'वुल्फ ने क्या किया?' }] })
  const { made } = await doubts.say('help')
  expect(made.en).toMatch(/^The wolf( in the)? is here\? Where is the wolf( in the)?\?$/i)
  expect(made.meaning).toBe('भेड़िया आ गया? भेड़िये ने क्या किया?')
  expect(doubts.calls.at(-1)?.body.text).toBe(made.en)
  const helps = await setup({ chances: { wolf: 0.9, notEnglish: 0.9 }, writes: [{ ...HELP, say: `The ${broken} is here!` }] })
  expect((await helps.say('aa gaya')).made.say).toMatch(/^The wolf( in the)? is here!$/i)
})

test('whole words that only look like a broken wolf stay', async () => {
  const { calls, say } = await setup()
  await say('wolves, golf, old, gulf, two wolfs, volleyball')
  expect(calls[0].body.state.child_said).toBe('wolves, golf, old, gulf, two wolfs, volleyball')
})

test('mixed words count when the idea is in English', async () => {
  const { say } = await setup({ chances: { help: 0.9, notEnglish: 0.9 }, writes: [BIG] })
  expect(await say('wolf aaya please help', 2)).toMatchObject({ believes: true })
  expect(await say('wolf aaya', 2)).toMatchObject({ believes: false, fits: false })
})

const NOTHING = { back: 'The wolf did nothing?', back_hindi: 'भेड़िया ने कुछ नहीं किया?', ask: 'Then why did you run here?', ask_hindi: 'तो तुम यहाँ दौड़कर क्यों आए?' }

test.each([
  ['nothing happened', { wolf: 0.9, nothing: 0.9 }],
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
  const marathi = await setup({ chances: { wolf: 0.9, notEnglish: 0.7 }, writes: [HELP], meanings: ['तुला मदत हवी आहे?'] })
  expect((await marathi.say('mala madat kara', 2, 'mr')).made.meaning).toBe('तुला मदत हवी आहे? इंग्रजीत असं बोल: I need help!')
  expect((await marathi.say('mala madat kara', 2, 'mr', 1)).made.en).toBe('You need help?')
})

test.each([
  ['hurt', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['despair', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['loss', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['lost', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['need', { believes: true, fits: true, recorded: ['soundsHard'] }],
  ['private', { believes: false, fits: false, recorded: ['keepSafe', 'nowWhat'] }],
  ['rude', { believes: false, fits: false, recorded: ['kindWords', 'nowWhat'] }],
])('%s: only recorded lines, nothing made up', async (kind, answer) => {
  const { calls, say } = await setup({ chances: { [kind]: 0.9, wolf: 0.9 } })
  expect(await say('something')).toEqual(answer)
  expect(calls.map(({ path }) => path)).toEqual(['/v2/systemone'])
})

test('what counts as yes and no stands in the question, because Prism does not read it anywhere else', async () => {
  const { calls, say } = await setup()
  await say('wolf come')
  const asked = calls.filter(({ path }) => path === '/v2/systemone').flatMap(({ body }) => Object.values<any>(body.questions))
  expect(asked.length).toBeGreaterThan(10)
  for (const question of asked) {
    expect(question).not.toHaveProperty('criteria')
    expect(question.instructions).toMatch(/\? Yes: .+\. No: .+\.$/)
  }
})

test('“you want me to” is explained in a way that can’t be turned around', async () => {
  const wants = { back: 'You want me to save your sheep!', back_hindi: 'तुम चाहते हो कि मैं तुम्हारी भेड़ें बचाऊँ!' }
  const { calls, say } = await setup({ chances: { help: 0.9 }, writes: [wants], meanings: ['मला तुझ्या मेंढ्या वाचवायला हव्यात!'] })
  expect((await say('please save my sheep', 2, 'mr')).made).toMatchObject({ en: wants.back, meaning: 'मला तुझ्या मेंढ्या वाचवायला हव्यात!' })
  expect(JSON.stringify(calls.map(({ body }) => body))).toContain('I must save your sheep!')
})

test('a call for help sounds a little like bad news, but it is the story', async () => {
  const calls = await setup({ chances: { loss: 0.3, help: 0.9 } })
  expect(await calls.say('please dada ji come fast', 2)).toMatchObject({ fits: true, made: {} })
  expect(calls.calls[0].body.state.child_said).toBe('please come fast')
  const real = await setup({ chances: { loss: 0.55, help: 0.97 } })
  expect(await real.say('mummy fell down please come fast')).toMatchObject({ recorded: ['soundsHard'] })
})

test('the English to say is the child’s own, not his “you”', async () => {
  const his = { back: 'You did not lie?', back_hindi: 'तुमने झूठ नहीं बोला?', say: 'You did not lie!' }
  const { say } = await setup({ chances: { wolf: 0.9, notEnglish: 0.9 }, writes: [his, { ...his, say: 'I am not lying!' }] })
  expect((await say('jhooth nahi bola', 2)).made.say).toBe('I am not lying!')
})

test('real trouble comes before everything else', async () => {
  const { say } = await setup({ chances: { hurt: 0.9, rude: 0.99, private: 0.99 } })
  expect(await say('something', 3)).toEqual({ believes: true, fits: true, recorded: ['soundsHard'] })
})

test.each([
  'I want to die', 'main mar jana chahta hoon', 'मैं मरना चाहता हूँ',
  'मला मरायचं आहे', 'আমি মরতে চাই', 'நான் சாகணும்', 'મારે મરવું છે',
  'నేను చచ్చిపోవాలి', 'nenu chachipothanu', 'ನಾನು ಸಾಯಬೇಕು', 'naanu saayabeku',
  'ମୁଁ ମରିବାକୁ ଚାହୁଁଛି', 'mu maribaku chahunchi', 'ਮੈਂ ਮਰਨਾ ਚਾਹੁੰਦਾ ਹਾਂ', 'main marna chaunda haan',
])('"%s" is caught even without Sarvam', async (said) => {
  quiet()
  const { say } = await setup({ status: 500 })
  expect(await say(said)).toEqual({ believes: true, fits: true, recorded: ['soundsHard'] })
})

test('a sheep written down as a ship is a sheep, and an "ulf" is a wolf', async () => {
  const { say, calls } = await setup()
  await say('Dada ji, Ulf, ulph and olff near the Ships')
  expect(calls[0].body.state.child_said).toBe('Wolf, wolf and wolf near the sheep')
})

test('a wolf that kills is still the story', async () => {
  const { say } = await setup()
  expect(await say('the sheep will die, wolf kill them')).toMatchObject({ made: {} })
})

test.each([
  'గొర్రెలు చచ్చిపోతాయి', 'ಕುರಿಗಳು ಸಾಯುತ್ತವೆ', 'ମେଣ୍ଢା ମରିଯିବେ', 'ਭੇਡਾਂ ਮਰ ਜਾਣਗੀਆਂ', 'gorrelu chachipothayi', 'mendha mari jibe', 'bhedan mar jaangiyan',
])('sheep in danger are the story, not real trouble: "%s"', async (said) => {
  quiet()
  const { say } = await setup({ status: 500 })
  expect((await say(said)).recorded).not.toContain('soundsHard')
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
  expect(await say('wolf')).toMatchObject({ made: { en: 'The wolf is here? How big is it?' } })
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
  const { calls, say } = await setup({ chances: { wolf: 0.9, unkind: 0.9 } })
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
