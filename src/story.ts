import type { English } from './languages'
import wolf from './pages/pictures/wolf-story.webp'
import woodcutter from './pages/pictures/woodcutter-story.webp'
import { dayName, useProgress } from './progress'
import { firstScene, storyWith } from './scenes'

export type StoryId = 'wolf' | 'woodcutter'

/** The stories behind the big button. */
export const STORIES: Record<StoryId, { en: English; picture: string }> = {
  wolf: { en: 'The Boy Who Cried Wolf', picture: wolf },
  woodcutter: { en: 'The Honest Woodcutter', picture: woodcutter },
}

type Played = Pick<ReturnType<typeof useProgress.getState>, 'stories' | 'last' | 'left'>

/** The child never has to choose. The wolf comes first, until it is finished once. Then the stories take turns, also on the same day. */
export function storyFor({ stories, last }: Pick<Played, 'stories' | 'last'>): StoryId {
  if (!stories.wolf) return 'wolf'
  return last?.story === 'woodcutter' ? 'wolf' : 'woodcutter'
}

/** The scene they left today. A new day starts the story from the beginning. */
export function sceneLeft({ left, ...played }: Played, today = dayName()) {
  const story = storyFor(played)
  const isHere = left?.day === today && storyWith(left.screen) === story && left.screen !== firstScene(story)
  return isHere ? left.screen : undefined
}

/** Where the big button leads. */
export const sceneToPlay = (played: Played = useProgress.getState()) => sceneLeft(played) ?? firstScene(storyFor(played))
