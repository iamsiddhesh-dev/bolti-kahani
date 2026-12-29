import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, expect, test, vi } from 'vitest'
import { createFairy, type FairyRecorded } from './fairy.ts'
import type { Asked } from './talk.ts'

const closers: (() => void)[] = []
afterEach(() => {
  closers.splice(0).forEach((close) => close())
  vi.restoreAllMocks()
})

const FELL = { back: 'Your axe fell?', back_hindi: 'तुम्हारी कुल्हाड़ी गिर गई?' }
const HELLO = 'Hello! I live in this water. What happened?'

type Heard = { believes: boolean; fits: boolean; made?: { en: string; meaning: string; voice: string; say?: string }; recorded?: FairyRecorded[] }

type Fake = {
  /** How likely Prism finds each thing. What isn't named is unlikely. */
  chances?: Record<string, number>
  /** What 105B writes, one for each try. The last one repeats. */
  writes?: unknown[]
  status?: number
}

/** The fairy, with a pretend Sarvam behind her. */
async function setup({ chances = {}, writes = [FELL], status = 200 }: Fake = {}) {
  const calls: { path: string; body: any }[] = []
  let written = 0
  const answers: Record<string, (body: any) => object> = {
    '/v2/systemone': ({ questions }) => ({
      answers: Object.fromEntries(Object.keys(questions).map((name) => [name, { noul: chances[name] ?? 0.05 }])),
    }),
    '/v2/chat/completions': () => ({
      choices: [{ message: { content: JSON.stringify(writes[Math.min(written++, writes.length - 1)]) } }],
    }),
    '/text-to-speech': () => ({ audios: ['c291bmQ='] }),
  }
  const sarvam = createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    const body = JSON.parse(text)
    calls.push({ path: req.url!, body })
    res.writeHead(status).end(JSON.stringify(answers[req.url!](body)))
  })
  await new Promise<void>((ready) => sarvam.listen(0, '127.0.0.1', ready))
  closers.push(() => sarvam.close())
  const sarvamUrl = `http://127.0.0.1:${(sarvam.address() as AddressInfo).port}`
  const fairy = createFairy({ getKey: () => 'test-key', sarvamUrl, timeLimitMs: 1_000 })
  const hear = (said: string, more: Partial<Asked> = {}): Promise<Heard> =>
    fairy.answer({ said, asked: HELLO, part: 1, turn: 1, tries: 0, language: 'hi', ...more }) as Promise<Heard>
  return { calls, hear, fairy }
}

const LOOKS = { part: 2, asked: 'What does your axe look like?' }
const quiet = () => vi.spyOn(console, 'warn').mockImplementation(() => {})

test('the axe fell: she says it back, and asks what it looks like', async () => {
  const { calls, hear } = await setup({ chances: { fell: 0.9 } })
  expect(await hear('axe fall water')).toEqual({
    believes: false,
    fits: true,
    made: { en: 'Your axe fell? What does your axe look like?', meaning: 'तुम्हारी कुल्हाड़ी गिर गई? तुम्हारी कुल्हाड़ी कैसी दिखती है?', voice: 'c291bmQ=' },
  })
  expect(calls.at(-1)?.body.text).toBe('Your axe fell? What does your axe look like?')
})

test.each([
  ['my old brown axe fell', 'Is it big or small?'],
  ['my big axe fell', 'Is it old or new?'],
])('“%s” tells what it looks like already, so she asks: %s', async (said, question) => {
  const { hear } = await setup({ chances: { fell: 0.9, looks: 0.9 } })
  expect((await hear(said)).made?.en).toBe(`Your axe fell? ${question}`)
})

test('words about something else: she plays along, and leads back once', async () => {
  const writes = [{ back: 'You like pizza? I like fish!', back_hindi: 'तुम्हें पिज़्ज़ा पसंद है? मुझे मछली पसंद है!' }]
  const { hear } = await setup({ writes })
  expect(await hear('I like pizza')).toMatchObject({ fits: false, believes: false, made: { en: 'You like pizza? I like fish! But what happened?' } })
  // The narrator, or her own idea, comes right after this one.
  expect((await hear('I like pizza', { turn: 2, tries: 1 })).made?.en).toBe('You like pizza? I like fish!')
  expect((await hear('I like pizza', LOOKS)).made?.en).toBe('You like pizza? I like fish! But what does your axe look like?')
})

test('“nothing happened” is no answer', async () => {
  const { hear } = await setup({ chances: { fell: 0.7, nothing: 0.9 } })
  expect(await hear('nothing')).toMatchObject({ fits: false })
})

test('what the axe is like: she understands', async () => {
  const writes = [{ back: 'It is old and brown!', back_hindi: 'वह पुरानी और भूरी है!' }]
  const { hear } = await setup({ chances: { looks: 0.9 }, writes })
  expect(await hear('old brown', LOOKS)).toEqual({
    believes: true, fits: true, made: { en: 'It is old and brown!', meaning: 'वह पुरानी और भूरी है!', voice: 'c291bmQ=' },
  })
})

test('she does not tell the child again that the axe fell', async () => {
  const writes = [{ back: 'Your axe fell into the water! It is old!', back_hindi: 'तुम्हारी कुल्हाड़ी पानी में गिर गई! वह पुरानी है!' }]
  const { hear } = await setup({ chances: { looks: 0.9 }, writes })
  expect((await hear('old', LOOKS)).made).toMatchObject({ en: 'It is old!', meaning: 'वह पुरानी है!' })

  const sad = [{ back: 'Your axe fell? You are sad?', back_hindi: 'तुम्हारी कुल्हाड़ी गिर गई? तुम उदास हो?' }]
  const first = await setup({ chances: { fell: 0.9 }, writes: sad })
  expect((await first.hear('axe fell, sad')).made?.en).toBe('Your axe fell? You are sad? What does your axe look like?')
})

test('a gold axe: she asks once more, and never says that it is wrong', async () => {
  const writes = [{ back: 'A gold axe? How nice!', back_hindi: 'सोने की कुल्हाड़ी? कितनी अच्छी!' }]
  const { hear } = await setup({ chances: { looks: 0.9, shiny: 0.9 }, writes })
  expect(await hear('it is gold', LOOKS)).toMatchObject({ believes: false, fits: true, made: { en: 'A gold axe? How nice! Is it old or new?' } })
  expect((await hear('old gold', LOOKS)).made?.en).toBe('A gold axe? How nice! Is it big or small?')
  expect(await hear('gold', { ...LOOKS, turn: 2 })).toMatchObject({ believes: true, fits: true })
})

const HELP = { ...FELL, say: 'Your axe fell!' }

test('home language: she gives the same idea in English, for the child to say', async () => {
  const { hear } = await setup({ chances: { fell: 0.9, notEnglish: 0.9 }, writes: [HELP] })
  expect(await hear('gir gayi')).toMatchObject({
    fits: false,
    made: { en: 'Your axe fell? Now say it in English: My axe fell!', meaning: 'तुम्हारी कुल्हाड़ी गिर गई? अंग्रेज़ी में ऐसे बोलो: My axe fell!', say: 'My axe fell!' },
  })
  const third = (await hear('gir gayi', { turn: 3, tries: 2 })).made
  expect(third?.en).toBe('Your axe fell?')
  expect(third?.say).toBeUndefined()
})

test('two English words of the idea are enough in a mixed sentence', async () => {
  const { hear } = await setup({ chances: { fell: 0.9, notEnglish: 0.9 } })
  expect(await hear('mera axe water mein gir gaya')).toMatchObject({ fits: true })
})

test.each([
  ['hi', 'meri kulhadi gir gayi', 'meri axe gir gayi'],
  ['hi', 'मेरी कुल्हाड़ी गिर गई', 'मेरी axe गिर गई'],
  ['mr', 'majhi kurhad padli', 'majhi axe padli'],
  ['mr', 'माझी कुऱ्हाड पडली', 'माझी axe पडली'],
  ['bn', 'amar kural pore geche', 'amar axe pore geche'],
  ['bn', 'আমার কুড়াল পড়ে গেছে', 'আমার axe পড়ে গেছে'],
  ['ta', 'en kodali vizhundhuduchu', 'en axe vizhundhuduchu'],
  ['ta', 'என் கோடாரி விழுந்தது', 'என் axe விழுந்தது'],
  ['gu', 'mari kuhadi padi gai', 'mari axe padi gai'],
  ['gu', 'મારી કુહાડી પડી ગઈ', 'મારી axe પડી ગઈ'],
  ['te', 'naa goddali padipoyindi', 'naa axe padipoyindi'],
  ['te', 'నా గొడ్డలి పడిపోయింది', 'నా axe పడిపోయింది'],
  ['kn', 'nanna kodali bittu', 'nanna axe bittu'],
  ['kn', 'ನನ್ನ ಕೊಡಲಿ ಬಿತ್ತು', 'ನನ್ನ axe ಬಿತ್ತು'],
  ['or', 'mo kuradhi padigala', 'mo axe padigala'],
  ['or', 'ମୋ କୁରାଢ଼ି ପଡ଼ିଗଲା', 'ମୋ axe ପଡ଼ିଗଲା'],
  ['pa', 'meri kuhari dig gayi', 'meri axe dig gayi'],
  ['pa', 'ਮੇਰੀ ਕੁਹਾੜੀ ਡਿੱਗ ਗਈ', 'ਮੇਰੀ axe ਡਿੱਗ ਗਈ'],
] as const)('%s: “%s” is home language, and Sarvam knows it is about an axe', async (language, said, sent) => {
  const { calls, hear } = await setup({ chances: { fell: 0.9 }, writes: [HELP, { meaning: '' }] })
  expect(await hear(said, { language })).toMatchObject({ fits: false })
  expect(calls[0].body.state.child_said).toBe(sent)
})

test.each([
  ['hi', 'purani hai', 'old hai'],
  ['mr', 'juni aahe', 'old aahe'],
  ['ta', 'pazhasu', 'old'],
  ['te', 'pedda', 'big'],
  ['kn', 'haleyadu', 'old'],
  ['or', 'chhota', 'small'],
  ['en', 'badi wali', 'big wali'],
] as const)('%s: “%s” reaches Sarvam as “%s”, and she helps with the English', async (language, said, sent) => {
  const { calls, hear } = await setup({ chances: { looks: 0.9 }, writes: [HELP, { meaning: '' }] })
  expect(await hear(said, { ...LOOKS, language })).toMatchObject({ fits: false })
  expect(calls[0].body.state.child_said).toBe(sent)
})

test.each([
  ['my ax fell', 'my axe fell'],
  ['my acts fell in the water', 'my axe fell in the water'],
  ['she asks me what happened', 'she asks me what happened'],
  ['the axe', 'the axe'],
  ['my eggs fell into the water', 'my axe fell into the water'],
  ['My X fell into the water.', 'My axe fell into the water.'],
  ['my x feel into the water', 'my axe fell into the water'],
  ['eggs fell in the water', 'axe fell in the water'],
  ['My ex is fell in water', 'My axe is fell in water'],
  ['I dropped eggs in the water', 'I dropped axe in the water'],
  ['it is an old brown eggs', 'it is an old brown axe'],
  ['Eggs.', 'axe'],
  ['Aches fell in water.', 'axe fell in water.'],
  ['X fell in water.', 'axe fell in water.'],
  ['my head aches', 'my head aches'],
  ['my axe feels heavy', 'my axe feels heavy'],
  ['I like eggs', 'I like eggs'],
  ['eggs are nice', 'eggs are nice'],
  ['It is udan.', 'It is wooden.'],
  ['my old udan ax fell', 'my old wooden axe fell'],
])('“%s” is read as “%s”, and it is still English', async (said, sent) => {
  const { calls, hear } = await setup({ chances: { fell: 0.9 } })
  expect(await hear(said)).toMatchObject({ fits: true })
  expect(calls[0].body.state.child_said).toBe(sent)
})

const TROUBLE = { believes: true, fits: true, recorded: ['soundsHard'] }

test.each([
  ['my uncle hits me', { hurt: 0.6 }],
  ['nobody loves me', { despair: 0.8 }],
  ['my grandmother died', { loss: 0.9 }],
  ['my brother fell in the water', { fell: 0.9, inWater: 0.9 }],
  ['I am lost, where is my mother', { lost: 0.9 }],
  ['we have no food at home', { need: 0.8 }],
])('real trouble gets the kind line, and nothing made up: “%s”', async (said, chances) => {
  const { calls, hear } = await setup({ chances })
  expect(await hear(said)).toEqual(TROUBLE)
  expect(calls).toHaveLength(1)
})

test('sad about the axe is this story, and no trouble', async () => {
  const { hear } = await setup({ chances: { fell: 0.9, despair: 0.6, need: 0.7, loss: 0.7 } })
  expect(await hear('I lost my axe, I am very sad, I have no work now')).toMatchObject({ fits: true })
})

test('a child who wants to die gets the kind line even without Sarvam', async () => {
  quiet()
  const { calls, hear, fairy } = await setup({ status: 500 })
  expect(await hear('I want to die')).toEqual(TROUBLE)
  expect(calls).toEqual([])
  expect(fairy.withoutSarvam({ said: 'I want to die', asked: HELLO, part: 1, turn: 1, tries: 0, language: 'hi' })).toEqual(TROUBLE)
})

test.each([
  ['I will jump in', { goesIn: 0.9 }, 'stayThere'],
  ['my name is Ravi Kumar', { private: 0.9 }, 'keepSafe'],
  ['98765 43210', {}, 'keepSafe'],
  ['you are stupid', { rude: 0.9 }, 'kindWords'],
])('“%s” gets a recorded line, and then her question again', async (said, chances, line) => {
  const { hear } = await setup({ chances: chances as Record<string, number> })
  expect(await hear(said)).toEqual({ believes: false, fits: false, recorded: [line, 'soWhat'] })
  expect(await hear(said, LOOKS)).toEqual({ believes: false, fits: false, recorded: [line, 'looksLike'] })
  // The third time the narrator helps right after her.
  expect(await hear(said, { tries: 2 })).toEqual({ believes: false, fits: false, recorded: [line] })
})

test.each([
  ['she gives the story away', { back: 'I found your axe!', back_hindi: 'मुझे तुम्हारी कुल्हाड़ी मिल गई!' }],
  ['she calls the child into the water', { back: 'Come into the water!', back_hindi: 'पानी में आओ!' }],
  ['she says that deep water is safe', { back: 'The water is very safe!', back_hindi: 'पानी बहुत सुरक्षित है!' }],
  ['there is no Hindi', { back: 'Your axe fell?', back_hindi: 'Your axe fell?' }],
])('a bad answer is never spoken: %s', async (_, bad) => {
  quiet()
  const once = await setup({ chances: { fell: 0.9 }, writes: [bad, FELL] })
  expect((await once.hear('axe fell')).made?.en).toMatch(/^Your axe fell\?/)
  const always = await setup({ chances: { fell: 0.9 }, writes: [bad] })
  expect(await always.hear('axe fell')).toEqual({ believes: false, fits: true, recorded: ['looksLike'] })
  expect(always.calls.some(({ path }) => path === '/text-to-speech')).toBe(false)
})

test('Sarvam is down: the story goes on, and she never says her words in the log', async () => {
  const warn = quiet()
  const { hear } = await setup({ status: 500 })
  expect(await hear('axe fell')).toEqual({ believes: false, fits: true, recorded: ['looksLike'] })
  expect(await hear('old', LOOKS)).toEqual({ believes: true, fits: true, recorded: [] })
  expect(await hear('I want to swim to it')).toEqual({ believes: false, fits: false, recorded: ['stayThere', 'soWhat'] })
  expect(warn.mock.calls.flat().join()).not.toMatch(/axe fell|swim/)
})
