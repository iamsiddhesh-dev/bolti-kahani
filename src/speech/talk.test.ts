import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Answer } from '../../server/character'
import { readAsked } from '../../server/talk'
import { talk as story } from '../scenes/doubt/words'
import { talk as fairy } from '../scenes/tell/words'
import { NO_TALK, useGame } from '../store'
import { keepPlaying } from '../scenes/stop'
import { stopCoach } from './coach'
import { closeHelpline, openHelpline } from './helpline'
import { hearPartner, talk } from './talk'

const { log, shown, turns, early } = vi.hoisted(() => ({
  log: [] as string[],
  /** What stands on screen when each voice starts: the caption, the card, or else what the flower says. */
  shown: [] as string[],
  /** What the child says each time the mic opens. Nothing means the mic failed. */
  turns: [] as (string | undefined)[],
  /** What the page hears before the mic shuts, and what is asked by then. */
  early: { heard: [] as [words: string, isFinal: boolean, thenWaitMs: number][] },
}))

vi.mock('../sound', () => ({ soundIsBack: async () => {} }))
vi.mock('../voices', () => ({
  voicesDone: async () => {},
  hush: () => {},
  isTalking: () => false,
  openVoice: async (name: string) => name,
  async say(...voices: (string | Promise<string>)[]) {
    log.push((await Promise.all(voices)).join(' '))
    const { aside, talk, mic } = useGame.getState()
    shown.push(aside?.en ?? (mic === 'next' ? mic : (talk.hint?.en ?? mic)))
  },
}))
vi.mock('./turn', () => ({
  endTurn: () => {},
  skipTurn: () => log.push('he believes'),
  waitForChild: () => log.push('wait'),
  takeFreeTurn: async (onWords: (words: string, isFinal: boolean) => void) => {
    log.push('mic')
    for (const [words, isFinal, ms] of early.heard.splice(0)) {
      onWords(words, isFinal)
      await new Promise((done) => setTimeout(done, ms))
      log.push(`asked ${asked.length}`)
    }
    if (!turns.length) return new Promise(() => {})
    return turns.shift()
  },
}))

const made = (en: string, believes = false): Answer => ({ believes, fits: true, made: { en, meaning: 'हिंदी', voice: `new:${en}` } })
/** The words gave him no reason to come. */
const unfit = (en: string, say?: string): Answer => ({ believes: false, fits: false, made: { en, meaning: 'हिंदी', voice: `new:${en}`, say } })
const asked: { said: string; asked: string; turn: number; tries: number }[] = []

/** A pretend server that gives these answers in order. Like the real one, it refuses what it does not know. */
function serverSays(...answers: Answer[]) {
  vi.stubGlobal('fetch', async (_url: string, { body }: { body?: string }) => {
    if (!body) return new Response() // only opens the connection
    if (!readAsked(body)) return new Response('', { status: 400 })
    asked.push(JSON.parse(body))
    return Response.json(answers.shift())
  })
}

const FIRST_TIME = ['hi/calm/now-you', 'mic']

beforeEach(() => {
  stopCoach()
  log.length = shown.length = turns.length = asked.length = 0
  useGame.setState({ talk: NO_TALK, aside: null })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('two turns in their own words win him over', async () => {
  turns.push('wolf come', 'he near sheep')
  serverSays(made('The wolf is here? Where?'), made('It is near your sheep!', true))
  await talk(story)
  expect(log).toEqual([
    ...FIRST_TIME, 'new:The wolf is here? Where?',
    'mic', 'new:It is near your sheep!', 'he believes',
  ])
  expect(asked).toEqual([
    { said: 'wolf come', asked: 'You again? Is it another joke?', part: 1, turn: 1, tries: 0, language: 'hi' },
    { said: 'he near sheep', asked: 'The wolf is here? Where?', part: 1, turn: 2, tries: 0, language: 'hi' },
  ])
  expect(useGame.getState()).toMatchObject({ aside: null, talk: { answers: 2, helpline: false } })
})

test('he says "Hmm" only when his answer takes a while', async () => {
  turns.push('wolf come')
  vi.stubGlobal('fetch', async () => {
    await new Promise((done) => setTimeout(done, 600))
    return Response.json(made('The wolf is here!', true))
  })
  await talk(story)
  expect(log).toEqual([...FIRST_TIME, '5-hmm', 'new:The wolf is here!', 'he believes'])
})

const IDEA = ['5-idea', 'hi/calm/now-you', 'mic']
const SHORTER = ['hi/calm/5-stuck', 'hi/calm/english/5-line', 'hi/calm/now-you', 'mic']
const TOGETHER = ['hi/calm/together', 'hi/calm/english/5-line', 'hi/calm/now-you', 'mic']
const SAID_TOGETHER = [...TOGETHER, 'he believes']

test('words that give no reason: more help each time, then they say it together', async () => {
  turns.push('it did nothing', 'mango', 'banana', 'apple')
  serverSays(unfit('It did nothing? Then why did you run here?'), unfit('A mango!'), unfit('A banana too!'), unfit('An apple!'))
  await talk(story)
  expect(log).toEqual([
    ...FIRST_TIME, 'new:It did nothing? Then why did you run here?',
    ...IDEA, 'new:A mango!',
    ...SHORTER, 'new:A banana too!',
    ...SAID_TOGETHER,
  ])
  // What he offers is not a question to answer.
  expect(asked.map(({ asked, turn, tries }) => [asked, turn, tries])).toEqual([
    ['You again? Is it another joke?', 1, 0],
    ['It did nothing? Then why did you run here?', 2, 1],
    ['A mango!', 3, 2],
    ['A banana too!', 4, 2],
  ])
})

test('the sentence to try stands on the card while the child speaks', async () => {
  turns.push('it did nothing')
  serverSays(unfit('It did nothing?'))
  void talk(story)
  await vi.waitFor(() => expect(log.filter((entry) => entry === 'mic')).toHaveLength(2))
  expect(useGame.getState()).toMatchObject({ aside: null, talk: { hint: { en: 'The wolf is near my sheep!' } } })
})

test('home language: what they meant, in English, stands on the card. It wins him over', async () => {
  turns.push('landga aala', 'the wolf is here')
  serverSays(unfit('The wolf is here? Now say it in English: The wolf is here!', 'The wolf is here!'), made('The wolf is here!', true))
  await talk(story)
  expect(log).toEqual([
    ...FIRST_TIME, 'new:The wolf is here? Now say it in English: The wolf is here!',
    'hi/calm/now-you', 'mic', 'new:The wolf is here!', 'he believes',
  ])
  expect(asked[1]).toMatchObject({ turn: 2, tries: 1 })
})

test('quiet after one try: the shorter help comes, and then they say it together', async () => {
  turns.push('mango', '', 'banana', 'apple')
  serverSays(unfit('A mango!'), unfit('A banana!'), unfit('An apple!'))
  await talk(story)
  expect(log).toEqual([...FIRST_TIME, 'new:A mango!', ...IDEA, ...SHORTER, 'new:A banana!', ...SAID_TOGETHER])
})

test('quiet once: the narrator gives them something to say. It is not a turn', async () => {
  turns.push('', 'the wolf is here')
  serverSays(made('The wolf is here!', true))
  await talk(story)
  expect(log.slice(2, 6)).toEqual(['hi/calm/5-stuck', 'hi/calm/english/5-line', 'hi/calm/now-you', 'mic'])
  expect(asked[0]).toMatchObject({ turn: 1, tries: 2 })
})

test('quiet twice: they say it together, and then any word is enough', async () => {
  turns.push('', '', 'umm')
  serverSays(unfit('What did you say?'))
  await talk(story)
  expect(log.slice(-6)).toEqual(['mic', ...SAID_TOGETHER])
})

test('quiet all the time: he never believes by himself. She invites them once more, and then the story waits', async () => {
  turns.push('', '', '', '')
  serverSays()
  await talk(story)
  expect(log.slice(-9)).toEqual([...TOGETHER, ...TOGETHER, 'wait'])
  expect(log).not.toContain('he believes')
  expect(asked).toEqual([])
  expect(useGame.getState()).toMatchObject({ aside: null, talk: { partner: 'waiting' } })
})

test('real trouble is heard also when any word is enough', async () => {
  useGame.setState({ screen: 'doubt', beat: 'line', stopping: false })
  turns.push('', '', 'my uncle hits me')
  serverSays({ believes: true, fits: true, recorded: ['soundsHard'] })
  await talk(story)
  expect(asked.map(({ said }) => said)).toEqual(['my uncle hits me'])
  expect(log.slice(-3, -1)).toEqual(['5-hard', 'hi/5-hard'])
  expect(useGame.getState()).toMatchObject({ stopping: true, talk: { helpline: true, helping: true } })
  keepPlaying()
  closeHelpline()
})

test('no server: he has a ready-made line, and believes on the next turn', async () => {
  turns.push('wolf', 'wolf')
  vi.stubGlobal('fetch', async () => new Response('', { status: 500 }))
  await talk(story)
  expect(log).toEqual([...FIRST_TIME, '5-tell-more', 'mic', '5-face', 'he believes'])
})

test('a child in real trouble hears him in both languages. Then the phone numbers open, and the story waits', async () => {
  useGame.setState({ screen: 'doubt', beat: 'line', stopping: false })
  turns.push('my uncle hits me')
  serverSays({ believes: true, fits: true, recorded: ['soundsHard'] })
  await talk(story)
  expect(log.slice(2, 4)).toEqual(['5-hard', 'hi/5-hard'])
  expect(log).not.toContain('he believes')
  expect(useGame.getState()).toMatchObject({ stopping: true, talk: { helpline: true, helping: true } })

  keepPlaying()
  closeHelpline() // the page does this when it goes away
  expect(log.at(-1)).toBe('he believes')
  expect(useGame.getState()).toMatchObject({ stopping: false, talk: { helpline: true, helping: false } })

  // The button brings the numbers back, also over the question if they want to stop.
  openHelpline()
  expect(useGame.getState()).toMatchObject({ stopping: true, talk: { helping: true } })
  closeHelpline()
  openHelpline()
  expect(useGame.getState().talk.helping).toBe(true)
  keepPlaying()
  closeHelpline()
})

test('a phone without AbortSignal.any gets his real answers too', async () => {
  vi.stubGlobal('AbortSignal', Object.assign(Object.create(AbortSignal), { any: undefined }))
  turns.push('wolf come')
  serverSays(made('The wolf is here!', true))
  await talk(story)
  expect(log).toEqual([...FIRST_TIME, 'new:The wolf is here!', 'he believes'])
})

test('a broken mic stops the talk, and the help menu leads on', async () => {
  turns.push(undefined)
  await talk(story)
  expect(log).toEqual(FIRST_TIME)
})

test('an answer that comes after the child left is never spoken', async () => {
  turns.push('wolf')
  let answer = (_: Response) => {}
  vi.stubGlobal('fetch', () => new Promise<Response>((done) => (answer = done)))
  const talking = talk(story)
  await vi.waitFor(() => expect(log).toContain('5-hmm'))
  stopCoach()
  answer(Response.json(made('Too late')))
  await talking
  expect(log.at(-1)).toBe('5-hmm')
  expect(useGame.getState().aside).toBeNull()
})

test('hearing him again repeats his last words, and is not a new turn', async () => {
  turns.push('wolf')
  serverSays(made('Where is it?'), made('It is here!', true))
  void talk(story)
  await vi.waitFor(() => expect(log.filter((entry) => entry === 'mic')).toHaveLength(2))
  turns.push('here')
  await hearPartner(story)
  expect(log.slice(-5)).toEqual(['new:Where is it?', 'hi/calm/now-you', 'mic', 'new:It is here!', 'he believes'])
  expect(shown.slice(-3)).toEqual(['“Where is it?”', 'next', '“It is here!”'])
  expect(asked.map(({ turn }) => turn)).toEqual([1, 2])
})

test('he starts to think when the child pauses, and that answer is used', async () => {
  early.heard = [['wolf', false, 0], ['wolf come', true, 0]]
  turns.push('wolf come')
  serverSays(made('The wolf is here!', true))
  await talk(story)
  expect(log).toEqual([...FIRST_TIME, 'asked 0', 'asked 1', 'new:The wolf is here!', 'he believes'])
})

test('if the child goes on after a pause, he answers all of it', async () => {
  early.heard = [['Dada ji', true, 0], ['Dada ji I saw', false, 0], ['Dada ji I saw a wolf', true, 0]]
  turns.push('Dada ji I saw a wolf')
  serverSays(made('Yes, beta?'), made('You saw a wolf!', true))
  await talk(story)
  expect(asked.map(({ said }) => said)).toEqual(['Dada ji', 'Dada ji I saw a wolf'])
  expect(log).toContain('new:You saw a wolf!')
  expect(log).not.toContain('new:Yes, beta?')
})

test('every voice has its own words on screen, also when the child is quiet', async () => {
  turns.push('', '', undefined)
  await talk(story)
  expect(shown).toEqual(['next', 'Take your time. You can say:', 'The wolf is here!', 'next', 'Let’s say it together!', 'The wolf is here!', 'next'])
})

const LOOKS = 'Your axe fell? What does your axe look like?'

test('the fairy asks two things. Help starts again with the second one', async () => {
  turns.push('axe fall', 'mango', 'old')
  serverSays(made(LOOKS), unfit('A mango?'), made('It is old!', true))
  await talk(fairy)
  expect(log).toEqual([
    ...FIRST_TIME, `new:${LOOKS}`,
    'mic', 'new:A mango?', 'w2-idea-old', 'hi/calm/now-you',
    'mic', 'new:It is old!', 'he believes',
  ])
  expect(asked.map(({ asked, turn, tries }) => [asked, turn, tries])).toEqual([
    ['Hello! I live in this water. What happened?', 1, 0],
    [LOOKS, 1, 0],
    ['A mango?', 2, 1],
  ])
  expect(asked).toMatchObject([{ part: 1 }, { part: 2 }, { part: 2 }])
})

test('quiet twice in the first part: they say it together, and she still asks the second thing', async () => {
  turns.push('', '', 'umm', 'brown')
  serverSays(unfit('What did you say?'), made('It is brown!', true))
  await talk(fairy)
  expect(log).toEqual([
    ...FIRST_TIME, 'hi/calm/5-stuck', 'hi/calm/english/w2-line-fell', 'hi/calm/now-you',
    'mic', 'hi/calm/together', 'hi/calm/english/w2-line-fell', 'hi/calm/now-you', 'mic', 'w2-looks', 'hi/calm/now-you',
    'mic', 'new:It is brown!', 'he believes',
  ])
  expect(asked).toMatchObject([{ said: 'umm', part: 1 }, { said: 'brown', asked: 'What does your axe look like?', part: 2, turn: 1, tries: 0 }])
})

test('no server: the fairy still asks both things, and then looks for the axe', async () => {
  turns.push('axe', 'old')
  vi.stubGlobal('fetch', async () => new Response('', { status: 500 }))
  await talk(fairy)
  expect(log.filter((entry) => entry.startsWith('w2-'))).toEqual(['w2-looks'])
  expect(log.at(-1)).toBe('he believes')
})
