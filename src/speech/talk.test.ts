import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Answer } from '../../server/villager'
import { talk as story } from '../scenes/doubt/words'
import { NO_TALK, useGame } from '../store'
import { stopCoach } from './coach'
import { hearDadaJi, talk } from './talk'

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

const made = (en: string, believes = false): Answer => ({ believes, made: { en, meaning: 'हिंदी', voice: `new:${en}` } })
const asked: { said: string; asked: string; turn: number }[] = []

/** A pretend server that gives these answers in order. */
function serverSays(...answers: Answer[]) {
  vi.stubGlobal('fetch', async (_url: string, { body }: { body?: string }) => {
    if (!body) return new Response() // only opens the connection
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
    { said: 'wolf come', asked: 'You again? Is it another joke?', turn: 1, language: 'hi' },
    { said: 'he near sheep', asked: 'The wolf is here? Where?', turn: 2, language: 'hi' },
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

test('quiet once: the narrator gives them something to say. It is not a turn', async () => {
  turns.push('', 'the wolf is here')
  serverSays(made('The wolf is here!', true))
  await talk(story)
  expect(log.slice(2, 6)).toEqual(['hi/calm/5-stuck', 'hi/calm/english/5-line', 'hi/calm/now-you', 'mic'])
  expect(asked[0].turn).toBe(1)
})

test('quiet twice: they say it together and he believes, without the server', async () => {
  turns.push('', '')
  serverSays()
  await talk(story)
  expect(log.slice(-4)).toEqual(['mic', 'hi/calm/together', 'hi/calm/english/5-line', 'he believes'])
  expect(asked).toEqual([])
})

test('no server: he has a ready-made line, and believes on the next turn', async () => {
  turns.push('wolf', 'wolf')
  vi.stubGlobal('fetch', async () => new Response('', { status: 500 }))
  await talk(story)
  expect(log).toEqual([...FIRST_TIME, '5-tell-more', 'mic', '5-face', 'he believes'])
})

test('a child in real trouble hears him in both languages, and the phone numbers stay', async () => {
  turns.push('my uncle hits me')
  serverSays({ believes: true, recorded: ['soundsHard'] })
  await talk(story)
  expect(log.slice(2)).toEqual(['5-hard', 'hi/5-hard', 'he believes'])
  expect(useGame.getState().talk.helpline).toBe(true)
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
  await hearDadaJi(story)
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
  turns.push('', '')
  await talk(story)
  expect(shown).toEqual(['next', 'Take your time. You can say:', 'The wolf is here!', 'next', 'Let’s say it together!', 'The wolf is here!'])
})
