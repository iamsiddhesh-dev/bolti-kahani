import { beforeEach, expect, test, vi } from 'vitest'
import { STOP_QUESTION } from '../pages/homeWords'
import { useProgress } from '../progress'
import { useGame } from '../store'
import { SCENES, storyOf, type Screen } from '.'
import { advanceClock, clock, startScene } from './clock'
import { narrated } from './scene'
import { askToStop, keepPlaying } from './stop'

type Voice = { name: string; length: number; seconds: number; isOver: boolean; t: number }
const game = vi.hoisted(() => ({
  said: [] as string[],
  sounds: [] as string[],
  voice: undefined as Voice | undefined,
  waits: undefined as { name: string; left: number } | undefined,
  isSilent: false,
}))

vi.mock('../sound', () => {
  const sound = (name: string) => () => void game.sounds.push(name)
  return {
    soundIsBack: async () => {}, wakeSound: async () => {}, voiceLoudness: () => 0,
    voicePlaying: () => game.voice && { ...game.voice, voice: game.voice },
    note: sound('note'), hiss: sound('hiss'), bell: sound('bell'), dholLow: sound('low'), dholHigh: sound('high'),
  }
})
vi.mock('../voices', () => {
  const hush = () => {
    game.waits = undefined
    if (!game.voice?.isOver) game.voice = undefined
  }
  return {
    hush,
    voicesDone: async () => {},
    isTalking: () => Boolean(game.waits || (game.voice && !game.voice.isOver)),
    say(name: string) {
      hush()
      game.said.push(name)
      game.waits = { name, left: 0.05 }
      return Promise.resolve()
    },
  }
})

const FRAME = 1 / 60
/** Between 2 and 7 seconds, always the same for one voice. Some are longer than their part of the scene. */
const lengthOf = (name: string) => 2 + ([...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 50) / 10

/** The loudspeaker goes on for as long as the frame really took, also when the picture stands still. */
function hearFor(seconds: number) {
  const { voice, waits } = game
  if (voice && !voice.isOver) {
    voice.seconds = Math.min(voice.seconds + seconds, voice.length)
    voice.isOver = voice.seconds >= voice.length
  }
  if (!waits) return
  waits.left -= seconds
  if (waits.left > 0) return
  game.waits = undefined
  if (!game.isSilent) game.voice = { name: waits.name, length: lengthOf(waits.name), seconds: 0, isOver: false, t: clock.t }
}

type Trouble = {
  /** What happens once in the middle of voice number `at`, or right after it. */
  at?: number
  freeze?: number
  stops?: 'in a voice' | 'after it'
  /** For so many seconds the loudspeaker stops, and the picture goes on. */
  stalls?: number
}

/** Plays a scene to its end and gives back all that was seen and heard. */
function play(screen: Screen, { at, freeze = FRAME, stops, stalls = 0 }: Trouble = {}) {
  Object.assign(game, { said: [], sounds: [], voice: undefined, waits: undefined })
  const story = storyOf(screen)!
  const { speak, heard } = story.times
  const beats: string[] = []
  let stallsUntil = 0
  useGame.setState({ screen: 'home', stopping: false })
  let [real, turnFrom, wasIn, worst, ahead, calmFrom, left] = [0, 0, false, 0, 0, 0, 0]
  const unsubscribe = useGame.subscribe(({ screen: now, beat }) => {
    if (now === screen && beat !== 'end' && beats.at(-1) !== beat) beats.push(beat)
  })
  startScene(screen)
  while (useGame.getState().screen === screen && useGame.getState().beat !== 'end' && real < 200) {
    const voice = game.voice
    const isMiddle = !wasIn && at !== undefined && game.said.length === at + 1 && voice &&
      (stops === 'after it' ? voice.isOver && !game.waits && useGame.getState().beat !== 'line' : voice.seconds > voice.length * 0.45)
    const took = isMiddle ? freeze : FRAME
    if (isMiddle) {
      wasIn = true
      calmFrom = real + freeze * 1.4 + 0.1
      left = voice.length - voice.seconds
      stallsUntil = real + stalls
      if (stops) {
        askToStop()
        const stood = clock.t
        for (let i = 0; i < 400; i++) {
          hearFor(FRAME)
          advanceClock(story, FRAME)
        }
        expect(clock.t).toBe(stood)
        keepPlaying()
        if (stops === 'after it') {
          const from = clock.t
          for (let i = 0; i < 15; i++) advanceClock(story, FRAME)
          if (clock.t - from > 0.55) throw new Error('the clock ran after a voice that is not in the story')
        }
      }
    }
    if (real >= stallsUntil) hearFor(took)
    const before = clock.t
    advanceClock(story, Math.min(took, 0.1))
    real += took
    if (useGame.getState().screen !== screen) break
    // `expect` is too slow for every frame.
    if (!stops && clock.t < before) throw new Error(`the clock went back at ${before}`)
    if (!useGame.getState().said && clock.t > speak) throw new Error('the clock went past the turn of the child')
    if (clock.t >= speak && clock.t < heard && !useGame.getState().said) {
      turnFrom ||= real
      if (real - turnFrom > 1) useGame.setState({ said: true })
    }
    if (game.voice && !game.voice.isOver && clock.t < speak) ahead = Math.max(ahead, clock.t - game.voice.t - game.voice.seconds)
    // How far the hands are from the voice. Where a voice is too long for its part, the picture stands and waits.
    if (game.voice && !game.voice.isOver && clock.t > before && clock.t < speak && real > calmFrom) {
      worst = Math.max(worst, Math.abs(clock.t - game.voice.t - game.voice.seconds))
    }
  }
  unsubscribe()
  expect(real).toBeLessThan(200)
  // Steps and drums come many times a second, so only what comes once is counted: all but these.
  const once = game.sounds.filter((name) => name === 'note' || name === 'bell')
  return { beats, said: game.said, once: once.length, notes: once.filter((name) => name === 'note').length, worst, ahead, real, left }
}

const screens = (Object.keys(SCENES) as Screen[]).filter((screen) => storyOf(screen))
const cases = screens.flatMap((screen) => [0.3, 1, 3, 30].map((freeze) => [screen, freeze] as const))

beforeEach(() => {
  game.isSilent = false
  useProgress.setState({ language: 'hi', narrator: 'calm' })
})

test.each(cases)('%s: a picture frozen for %d s in any voice skips nothing and says nothing twice', (screen, freeze) => {
  const calm = play(screen)
  expect(calm.worst).toBeLessThan(0.13)
  for (let at = 0; at < calm.said.length; at++) {
    const { worst, ahead: _, real, left, ...seen } = play(screen, { at, freeze })
    expect(seen).toEqual({ beats: calm.beats, said: calm.said, once: calm.once, notes: calm.notes })
    expect(worst).toBeLessThan(0.13)
    // Only the time after the voice is lost. The rest is made up for, even if the voice ended before the picture was back.
    expect(real - calm.real).toBeLessThan(Math.max(0, freeze - left) + Math.min(freeze, left) / 3 + 0.4)
  }
})

test.each(screens)('%s: the question over the story does not move it, and only the cut voice is said again', (screen) => {
  const calm = play(screen)
  for (let at = 0; at < calm.said.length; at++) {
    const { beats, said, worst } = play(screen, { at, stops: 'in a voice' })
    expect(beats).toEqual(calm.beats)
    const again = calm.said.slice(0, at + 1).concat(narrated(STOP_QUESTION), calm.said.slice(at))
    expect(said).toEqual(again)
    expect(worst).toBeLessThan(0.13)
  }
})

test.each(screens)('%s: the picture never runs away from a loudspeaker that stops for a moment', (screen) => {
  const calm = play(screen)
  for (let at = 0; at < calm.said.length; at++) {
    const { beats, said, ahead } = play(screen, { at, stalls: 4 })
    expect({ beats, said }).toEqual({ beats: calm.beats, said: calm.said })
    expect(ahead).toBeLessThan(0.45)
  }
})

// In the turn of the child the line is said again, see stop.test.ts.
test.each(screens)('%s: the question in a silent moment changes nothing at all', (screen) => {
  const calm = play(screen)
  for (let at = 0; at < calm.said.length; at++) {
    const { beats, said } = play(screen, { at, stops: 'after it' })
    expect(beats).toEqual(calm.beats)
    expect(said.filter((name) => name !== narrated(STOP_QUESTION))).toEqual(calm.said)
  }
})

test.each(screens)('%s: without any sound the story goes the same way', (screen) => {
  const calm = play(screen)
  game.isSilent = true
  const { beats, said, notes } = play(screen) // the bells of the sheep ring for as long as they walk
  expect({ beats, said, notes }).toEqual({ beats: calm.beats, said: calm.said, notes: calm.notes })
})
