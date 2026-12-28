import { SCENES, storyOf, type Screen } from '../scenes'
import type { Line } from '../scenes/scene'
import type { useProgress } from '../progress'

/** A short practice, about a minute. */
const MOST_LINES = 5

/** The lines of all scenes, each one once. A function, because the scenes and the pages import each other. */
export function allLines() {
  const lines = (Object.keys(SCENES) as Screen[]).flatMap((name) => storyOf(name)?.line ?? [])
  return [...new Map(lines.map((line) => [line.en, line])).values()]
}

type Played = Pick<ReturnType<typeof useProgress.getState>, 'stories' | 'said'>

/** The lines they have said right in the stories. The one they said longest ago comes first, so every line comes back. */
export function linesToPractise({ said }: Pick<Played, 'said'>): Line[] {
  const lines = allLines()
  return said.flatMap((en) => lines.find((line) => line.en === en) ?? []).slice(0, MOST_LINES)
}

/** It is there from the first finished story on. */
export const canPractise = (played: Played) => Object.keys(played.stories).length > 0 && linesToPractise(played).length > 0
