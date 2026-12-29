import type { ComponentType } from 'react'
import { translate, type English, type Language } from '../languages'
import { pickedLanguage, useProgress } from '../progress'
import type { Answer } from '../../server/character'
import type { Actors, Company } from '../cast/company'
import type { Shot } from '../stage/shot'

/** Something said out loud. `voice` is a file in public/voices. */
export type Words = {
  voice: string
  /**
   * Said in the picked language. Only the narrator does this, the people in the story speak English.
   * 'always' is for words of Dada ji or the fairy so important that they say them in the child's language too, and
   * in Hindi to a child who picked English.
   */
  told?: true | 'always'
} & ({ en: English; meaning?: undefined } | MadeUp)

/** Something made up for this child. The meaning comes with it. */
type MadeUp = { en: string; meaning: string }

export const meaningOf = (words: Words, language: Language) =>
  words.meaning === undefined ? translate(words.en, language) : words.meaning

/** The narrator's voice, in the picked language. */
function byNarrator(voice: string) {
  const { language, narrator } = useProgress.getState()
  return `${language}/${narrator}/${voice}`
}

/** The narrator says the child's English line, in the same voice as all the rest. */
export function lineVoice({ voice }: { voice: string }) {
  const { language, narrator } = useProgress.getState()
  // The playful voice is one speaker in every language. The calm one is a different speaker in each.
  return narrator === 'playful' || language === 'en' ? `en/${narrator}/${voice}` : `${language}/${narrator}/english/${voice}`
}

/** The voice file for these words. */
export function narrated({ voice, told }: Words) {
  if (!told) return voice
  if (told !== 'always') return byNarrator(voice)
  const language = pickedLanguage()
  return `${language === 'en' ? 'hi' : language}/${voice}`
}

/** What the child has to say. */
export type Line = {
  voice: string
  en: English
  /** The last words before the line, for "Hear it again". */
  before: Words[]
  /** What the narrator says the first time the child is stuck. */
  stuck: Words
  /** What someone in the story says instead, when the child said “yes” and it is not true. */
  afterYes?: Words
  /** The child said the same line a moment ago, so the narrator doesn't say it first. */
  isKnown?: true
}

/** One thing the child tells in a free talk, and the help for it. */
export type Part = {
  /** The question that opens it. The first part opens with the talk. */
  ask?: Words
  /** What they say when an answer doesn't fit: something the child can say. */
  idea: Words
  /** The same for the child's card. It has no voice of its own. */
  ideaLine: Words
  /** Something shorter, for when that didn't help or the child is quiet. */
  line: Words
}

/** Someone asks, and the child answers in their own words. */
export type FreeTalk = {
  /** Who answers on our server. */
  path: '/villager' | '/fairy'
  /** What they say before the child's first turn. */
  opening: Words
  hmm: Words
  parts: Part[]
  /** A kind word from the narrator, before the shorter line. */
  stuck: Words
  /** The ready-made answers. */
  recorded: Record<string, Words[]>
  /** The answer when our server can't be reached. It is the one the server would give without Sarvam. */
  offline: (question: { part: number; turn: number; tries: number }) => Answer
}

export type Story = {
  /** The place in the story, for the garland. */
  number: number
  /** A story scene has a line to say, or a free talk. */
  line?: Line
  talk?: FreeTalk
  /** The words shown in each part of the scene. */
  captions: Record<string, Words>
  /** A laugh. It is a voice file too, but it has no words to show. */
  laugh?: string
  /**
   * The same words take 4 seconds in one language and 7 in another. When the voice of a part is over, the clock leaves out what
   * is left of these times, `[from, to]`. Each one ends where the picture cuts, so nobody sees it. No sound may start in one.
   */
  rests?: [from: number, to: number][]
  /** The clock waits at `speak` for the child's voice, and at `heard` until they are done. */
  times: { speak: number; heard: number; end: number }
  /** Which part of the scene we are in. It must be 'line' while the child can speak, and 'end' at the end. */
  beatAt: (t: number) => string
  /** Plays every sound between two moments. */
  playSounds: (before: number, t: number) => void
}

export type Scene = {
  Screen: ComponentType
  stage: (company: Company) => Actors
  /** `t` is the scene's own time, or time since the page opened if there is no story. */
  shoot: (shot: Shot, t: number, dt: number, isTall: boolean) => void
  story?: Story
}

/** What the child hears before they speak a line: what it means, then the English. */
export function promptOf(line: Line) {
  return pickedLanguage() === 'en' ? [lineVoice(line)] : [byNarrator(line.voice), lineVoice(line)]
}

/** The first thing said in a scene. Some scenes open with a quiet moment, so it may come a little later. */
export const firstWords = ({ captions, beatAt }: Story) => captions[beatAt(0)] ?? Object.values(captions)[0]

/** Every voice of a story, in the picked language. */
export function voicesIn(story?: Story) {
  if (!story) return []
  const { line, talk, captions, laugh } = story
  const words = Object.values(captions)
  const names: string[] = laugh ? [laugh] : []
  if (line) {
    names.push(...promptOf(line))
    words.push(line.stuck, ...(line.afterYes ? [line.afterYes] : []))
  }
  if (talk) {
    names.push(...talk.parts.map(({ line }) => lineVoice(line)))
    words.push(talk.opening, talk.hmm, talk.stuck, ...talk.parts.flatMap(({ ask, idea }) => (ask ? [ask, idea] : [idea])))
    words.push(...Object.values(talk.recorded).flat())
  }
  return [...names, ...words.map(narrated)]
}
