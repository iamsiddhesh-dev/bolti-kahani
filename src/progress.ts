import { create } from 'zustand'
import { LANGUAGES, type Language } from './languages'
import type { Screen } from './scenes'
import type { StoryId } from './story'

/** We tell the story, in the voice the child likes. Both speak every language. */
export type Narrator = 'calm' | 'playful'

/** What the game remembers. It stays in this browser. There is no name and no login. */
type Progress = {
  /** What they listen in. They always speak English. */
  language: Language
  narrator: Narrator
  /** They have picked their language, so the first steps are done. */
  welcomed: boolean
  /** Every day with a finished story, oldest first, like "2026-12-27". */
  days: string[]
  /** How many times each story was finished. */
  stories: Partial<Record<StoryId, number>>
  /** The story they finished last, and the day. */
  last?: { story: StoryId; day: string }
  /** The kite they brought to the front on Home. It is not saved: next time we suggest one again. */
  picked?: StoryId
  /** The scene they left before the end, and the day. */
  left?: { screen: Screen; day: string }
  /** The last day on which they did the practice to its end, and spoke in it. */
  practised?: string
  /** Lines from the stories that were heard right. Never anything from the free talk. */
  said: string[]
}

const PLACE = 'bolti-kahani'
const DAY_MS = 86_400_000

/** The first language of this phone that we have. Many phones in India are set to English, so that says nothing. */
function guessLanguage(): Language {
  const ofPhone = globalThis.navigator?.languages ?? []
  const ours = ofPhone.map((each) => LANGUAGES.find(({ code }) => code !== 'en' && each.startsWith(code)))
  return ours.find(Boolean)?.code ?? 'hi'
}

function load(): Progress {
  const fresh: Progress = {
    language: guessLanguage(),
    narrator: 'calm',
    welcomed: false,
    days: [],
    stories: {},
    said: [],
  }
  try {
    const saved: Partial<Progress> = JSON.parse(localStorage.getItem(PLACE) ?? '{}')
    return { ...fresh, ...saved }
  } catch {
    return fresh // a private window may not let us save. The game works without it.
  }
}

export const useProgress = create<Progress>(load)

export const useLanguage = () => useProgress((progress) => progress.language)
export const pickedLanguage = () => useProgress.getState().language

useProgress.subscribe((progress) => {
  try {
    localStorage.setItem(PLACE, JSON.stringify({ ...progress, picked: undefined }))
  } catch {
    // Same as above.
  }
})

/** The day where the child is, not in London. */
export function dayName(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

const dayNumber = (day: string) => Math.round(Date.parse(day) / DAY_MS)

/** One flower for a day, however often they play. Tells if this one is new. */
export function openFlower(today = dayName()) {
  const { days } = useProgress.getState()
  if (days.includes(today)) return false
  useProgress.setState({ days: [...days, today].sort() })
  return true
}

/** A finished story opens the flower of the day. Tells if it is new. */
export function finishStory(id: StoryId, today = dayName()) {
  const { stories } = useProgress.getState()
  useProgress.setState({
    stories: { ...stories, [id]: (stories[id] ?? 0) + 1 },
    last: { story: id, day: today },
    left: undefined,
  })
  return openFlower(today)
}

/** The practice is over, and the child has spoken in it. It opens the flower of the day too. Tells if that one is new. */
export function finishPractice(today = dayName()) {
  useProgress.setState({ practised: today })
  return openFlower(today)
}

/** They went home before the end. */
export const rememberPlace = (screen: Screen, today = dayName()) => useProgress.setState({ left: { screen, day: today } })
export const forgetPlace = () => useProgress.setState({ left: undefined })

export function rememberSaid(line: string) {
  const { said } = useProgress.getState()
  // The newest one is last.
  useProgress.setState({ said: [...said.filter((each) => each !== line), line] })
}

/** The flowers hang on through one missed day. After two in a row they fall, and a new garland starts. */
const HOLDS_ON = 2

function garlandUntil(days: string[], until: number) {
  let next = until
  const garland: string[] = []
  for (const day of days.toReversed()) {
    if (next - dayNumber(day) > HOLDS_ON) break
    garland.unshift(day)
    next = dayNumber(day)
  }
  return garland
}

/** The days whose flowers still hang there. */
export const garlandOf = (days: string[], today = dayName()) => garlandUntil(days, dayNumber(today))

export const longestGarland = (days: string[]) =>
  Math.max(0, ...days.map((day, i) => garlandUntil(days.slice(0, i + 1), dayNumber(day)).length))

/** How the garland is today. 'falling' means it is lost if they don't play today. */
export function garlandToday(days: string[], today = dayName()): 'none' | 'fallen' | 'falling' | 'waiting' | 'done' {
  const last = days.at(-1)
  if (last === undefined) return 'none'
  const daysAgo = dayNumber(today) - dayNumber(last)
  if (daysAgo <= 0) return 'done'
  if (daysAgo > HOLDS_ON) return 'fallen'
  return daysAgo === HOLDS_ON ? 'falling' : 'waiting'
}
