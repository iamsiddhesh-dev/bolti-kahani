import type { ComponentType } from 'react'
import type { Recorded } from '../../server/villager'
import type { Actors, Company } from '../cast/company'
import type { Shot } from '../stage/shot'

/** Something said out loud, and shown in both languages. `voice` is a file in public/voices. */
export type Words = { voice: string; en: string; hi: string }

/** What the child has to say. */
export type Line = Words & {
  hindiVoice: string
  /** The last voice before the line, for "Hear it again". */
  before: string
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
  const { line, talk, captions } = story
  const words = Object.values(captions)
  const names: string[] = []
  if (line) {
    names.push(line.hindiVoice)
    words.push(line, line.stuck)
  }
  if (talk) {
    names.push(talk.hindiVoice)
    words.push(talk.opening, talk.hmm, talk.stuck, talk.line, ...Object.values(talk.recorded).flat())
  }
  return [...names, ...words.map(({ voice }) => voice)]
}
