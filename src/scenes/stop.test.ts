import { beforeEach, expect, test, vi } from 'vitest'
import type { Answer } from '../../server/character'
import { coach } from '../speech/coach'
import { talk } from '../speech/talk'
import { useProgress } from '../progress'
import { NO_TALK, useGame } from '../store'
import { sceneToPlay, type StoryId } from '../story'
import { scenesOf, storyOf, type Screen } from '.'
import { advanceClock, clock, startScene } from './clock'
import type { Story } from './scene'
import { askToStop, goHome, keepPlaying } from './stop'

const { log, mic } = vi.hoisted(() => ({
  log: [] as string[],
  mic: { isOpen: false, hears: (_: string) => {} },
}))

vi.mock('../sound', () => ({
  soundIsBack: async () => {}, wakeSound: async () => {}, voiceLoudness: () => 0, voicePlaying: () => undefined,
  note: () => {}, hiss: () => {}, bell: () => {}, dholLow: () => {}, dholHigh: () => {},
}))
/** A voice goes on until it is cut, or `voiceEnds` is called. */
const voice = vi.hoisted(() => ({ ends: undefined as (() => void) | undefined }))
vi.mock('../voices', () => {
  const hush = () => {
    voice.ends?.()
    voice.ends = undefined
  }
  return {
    hush,
    voicesDone: async () => {},
    isTalking: () => voice.ends !== undefined,
    openVoice: async (name: string) => name,
    async say(...voices: (string | Promise<string>)[]) {
      hush()
      if (mic.isOpen) log.push('A VOICE WHILE THE MIC IS OPEN')
      let isCut = false
      for (const each of voices) {
        const name = await each
        if (isCut) return
        log.push(name)
        await new Promise<void>((done) => {
          voice.ends = () => {
            isCut = true
            done()
          }
          ended = () => {
            voice.ends = undefined
            done()
          }
        })
      }
    },
  }
})
let ended = () => {}
vi.mock('../speech/listen', () => ({
  isMicOff: () => false,
  listen({ onHeard }: { onHeard: (text: string, isFinal: boolean) => void }) {
    mic.isOpen = true
    log.push('mic')
    let shut = () => {}
    const done = new Promise<void>((resolve) => (shut = resolve))
    const stop = () => {
      mic.isOpen = false
      shut()
    }
    mic.hears = (text) => {
      onHeard(text, true)
      stop()
    }
    return { done, stop }
  },
}))

const settled = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
/** Every voice comes to its end until the mic opens. */
async function untilMic() {
  for (let i = 0; i < 20 && !mic.isOpen; i++) {
    await settled()
    if (!mic.isOpen) ended()
  }
  expect(mic.isOpen).toBe(true)
}
async function untilSaid(name: string) {
  for (let i = 0; i < 20 && log.at(-1) !== name; i++) {
    ended()
    await settled()
  }
  expect(log.at(-1)).toBe(name)
}

const QUESTION = 'hi/calm/home-stop'
const ALL = (['wolf', 'woodcutter'] as StoryId[]).flatMap((story) => scenesOf(story))
const withStory = (screen: Screen) => storyOf(screen) as Story

beforeEach(() => {
  mic.isOpen = false
  voice.ends = undefined
  useProgress.setState({ language: 'hi', narrator: 'calm', days: [], stories: {}, last: undefined, left: undefined })
  startScene('home')
  log.length = 0
})

/** Plays the scene, with a stop as soon as each voice has begun. Every voice must then come once more, and none may be lost. */
test.each(ALL)('a voice that was cut starts again, in every part of "%s"', async (screen) => {
  const story = withStory(screen)
  startScene(screen)
  const cut: string[] = []
  let isAgain = false
  for (let i = 0; i < 6000 && useGame.getState().screen === screen && useGame.getState().beat !== 'end'; i++) {
    const { beat, said } = useGame.getState()
    if (beat === 'line' && !said) useGame.setState({ said: true, mic: 'done' })
    advanceClock(story, 1 / 60)
    await Promise.resolve()
    await Promise.resolve()
    if (voice.ends === undefined || useGame.getState().beat === 'line') {
      ended()
      continue
    }
    const now = log.at(-1)!
    if (isAgain) {
      expect(now).toBe(cut.at(-1))
      ended()
      isAgain = false
      continue
    }
    const { beat: part } = useGame.getState()
    cut.push(now)
    askToStop()
    const before = clock.t
    for (let frame = 0; frame < 90; frame++) advanceClock(story, 1 / 60)
    expect(clock.t).toBe(before)
    keepPlaying()
    expect(useGame.getState().beat).toBe(part)
    isAgain = true
    // The voice may come a little after its part begins.
    for (let frame = 0; frame < 600 && !(voice.ends !== undefined && log.at(-1) === now); frame++) {
      advanceClock(story, 1 / 60)
      await Promise.resolve()
      await Promise.resolve()
      if (voice.ends !== undefined && log.at(-1) !== now) ended()
    }
  }
  expect(isAgain).toBe(false)
  expect(cut.length).toBeGreaterThan(0)
  expect(new Set(cut).size).toBe(cut.length)
})

test.each(ALL)('leaving in the child’s turn of "%s" shuts the mic, and the turn starts again', async (screen) => {
  const story = withStory(screen)
  startScene(screen)
  useGame.setState({ beat: 'line' })
  if (story.line) void coach(story.line)
  if (story.talk) void talk(story.talk)
  await untilMic()
  askToStop()
  await settled()
  expect(mic.isOpen).toBe(false)
  expect(log.at(-1)).toBe(QUESTION)
  ended()
  await settled()
  await settled()
  expect(log.at(-1)).toBe(QUESTION) // nothing goes on behind the question
  expect(useGame.getState()).toMatchObject({ stopping: true, mic: 'off' })
  askToStop() // a second tap changes nothing
  keepPlaying()
  await settled()
  const again = log.at(-1)
  expect(again).not.toBe('mic') // first the words, then the mic
  await untilMic()
  expect(log.filter((entry) => entry === QUESTION)).toHaveLength(1)

  askToStop()
  goHome()
  await settled()
  expect(mic.isOpen).toBe(false)
  expect(useGame.getState()).toMatchObject({ screen: 'home', page: 'home', stopping: false })
  if (scenesOf('woodcutter').includes(screen)) useProgress.setState({ stories: { wolf: 1 } })
  expect(sceneToPlay()).toBe(screen)
  expect(log).not.toContain('A VOICE WHILE THE MIC IS OPEN')
})

test('an answer that was cut is said again, and counts once', async () => {
  const story = withStory('doubt').talk!
  const answer: Answer = { believes: true, fits: true, made: { en: 'Near your sheep? I believe you!', meaning: 'हिंदी', voice: 'new' } }
  vi.stubGlobal('fetch', async () => Response.json(answer))
  startScene('doubt')
  useGame.setState({ beat: 'line' })
  void talk(story)
  await untilMic()
  mic.hears('the wolf is near my sheep')
  await vi.waitFor(() => expect(log.at(-1)).toBe('new'))
  askToStop()
  await settled()
  keepPlaying()
  await settled()
  expect(log.slice(-3)).toEqual(['new', QUESTION, 'new'])
  expect(useGame.getState().aside?.en).toBe('“Near your sheep? I believe you!”')
  ended()
  await settled()
  expect(useGame.getState()).toMatchObject({ said: true, talk: { answers: 1 } })
  vi.unstubAllGlobals()
})

test('help that was cut is said again, and is no new miss', async () => {
  startScene('doubt')
  useGame.setState({ beat: 'line' })
  void talk(withStory('doubt').talk!)
  await untilMic()
  mic.hears('')
  await untilSaid('hi/calm/5-stuck')
  askToStop()
  await settled()
  keepPlaying()
  await settled()
  expect(log.slice(-3)).toEqual(['hi/calm/5-stuck', QUESTION, 'hi/calm/5-stuck'])
  await untilMic()
})

test('the phone numbers for a child in trouble stay over the question', async () => {
  startScene('tell')
  useGame.setState({ beat: 'line', talk: { ...NO_TALK, helpline: true } })
  askToStop()
  expect(useGame.getState().talk.helpline).toBe(true)
  keepPlaying()
  expect(useGame.getState().talk.helpline).toBe(true)
})
