import type { ComponentType } from 'react'
import type { Recorded } from '../../server/villager'
import type { Actors, Company } from '../cast/company'
import type { Shot } from '../stage/shot'

/** Something said out loud, and shown in both languages. `voice` is a file in public/voices. */
export type Words = {
  voice: string
  /** Said after the English, if there is one. */
  hindiVoice?: string
  en: string
  hi: string
}
export const voicesOf = ({ voice, hindiVoice }: Words) => (hindiVoice ? [voice, hindiVoice] : [voice])

/** What the child has to say. */
export type Line = Words & {
  hindiVoice: string
  /** The last voices before the line, for "Hear it again". */
  before: string[]
  /** What the narrator says the first time the child is stuck. */
  stuck: Words
}

/** Dada ji asks, and the child answers in their own words. */
export type FreeTalk = {
  /** What he says before the child's first turn. */
  opening: Words
  hindiVoice: string
  hmm: Words
  /** What the narrator says when the child is quiet: a kind word, then something they can say. */
  stuck: Words
  line: Words
  /** His ready-made answers. */
  recorded: Record<Recorded, Words[]>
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

export function voicesIn(story?: Story) {
  if (!story) return []
  const { line, talk, captions, laugh } = story
  const words = Object.values(captions)
  const names: string[] = laugh ? [laugh] : []
  if (line) {
    words.push(line, line.stuck)
  }
  if (talk) {
    names.push(talk.hindiVoice)
    words.push(talk.opening, talk.hmm, talk.stuck, talk.line, ...Object.values(talk.recorded).flat())
  }
  return [...names, ...words.flatMap(voicesOf)]
}
