import type { ComponentType } from 'react'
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

export type Story = {
  /** The place in the story, for the garland. */
  number: number
  /** A beat that tells the part before in one line. It lights that part's flower. */
  bridge?: string
  line: Line
  /** The words shown in each part of the scene. */
  captions: Record<string, Words>
  /** The clock waits at `speak` for the child's voice, and at `heard` for the whole line. */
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
  const { line, captions } = story
  return [line.voice, line.hindiVoice, line.stuck.voice, ...Object.values(captions).map(({ voice }) => voice)]
}
