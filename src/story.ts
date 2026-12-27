import type { English } from './languages'
import wolf from './pages/pictures/wolf-story.webp'
import woodcutter from './pages/pictures/woodcutter-story.webp'
import { dayName, useProgress } from './progress'

export type StoryId = 'wolf' | 'woodcutter'

/** The stories behind the big button. */
export const STORIES: Record<StoryId, { en: English; picture: string }> = {
  wolf: { en: 'The Boy Who Cried Wolf', picture: wolf },
  woodcutter: { en: 'The Honest Woodcutter', picture: woodcutter },
}

type Played = Pick<ReturnType<typeof useProgress.getState>, 'days' | 'stories' | 'last'>

/**
 * The child never has to choose. The wolf comes first, until it is finished once. Then the stories take turns:
 * a new day has the one they did not play last, and the same day has the same one again.
 */
export function storyFor({ days, stories, last }: Played, today = dayName()): StoryId {
  if (!stories.wolf) return 'wolf'
  // Someone who played before there was a second story has no `last`. It was the wolf.
  const { story, day } = last ?? { story: 'wolf', day: days.at(-1) }
  if (day === today) return story
  return story === 'wolf' ? 'woodcutter' : 'wolf'
}
export const todaysStory = () => storyFor(useProgress.getState())
