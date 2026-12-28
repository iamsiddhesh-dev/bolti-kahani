import type { English } from './languages'
import wolf from './pages/pictures/wolf-story.webp'
import woodcutter from './pages/pictures/woodcutter-story.webp'
import { dayName, useProgress } from './progress'
import { firstScene, storyWith } from './scenes'
import { MARIGOLD_KITE, TEAL_KITE, type KiteColors } from './ui/kiteColors'

export type StoryId = 'wolf' | 'woodcutter'

/** The stories. Each one has its own kite, so a child knows it from far away. */
export const STORIES: Record<StoryId, { en: English; picture: string; colors: KiteColors }> = {
  wolf: { en: 'The Boy Who Cried Wolf', picture: wolf, colors: MARIGOLD_KITE },
  woodcutter: { en: 'The Honest Woodcutter', picture: woodcutter, colors: TEAL_KITE },
}
export const STORY_IDS = Object.keys(STORIES) as StoryId[]

type Played = Pick<ReturnType<typeof useProgress.getState>, 'stories' | 'last' | 'left' | 'picked'>

/** Where they left today, in any story. A new day starts a story from the beginning, and so does its first scene. */
function placeLeft({ left }: Played, today: string) {
  const story = left?.day === today ? storyWith(left.screen) : undefined
  return story && left!.screen !== firstScene(story) ? { story, screen: left!.screen } : undefined
}

/**
 * The kite in front. The child can bring any of them there. Until then it is the one they left in the middle, then the wolf
 * until it is finished once, and then the one they did not play last.
 */
export function storyFor(played: Played, today = dayName()): StoryId {
  const { stories, last, picked } = played
  if (picked) return picked
  const left = placeLeft(played, today)
  if (left) return left.story
  if (!stories.wolf) return 'wolf'
  return last?.story === 'woodcutter' ? 'wolf' : 'woodcutter'
}

/** The scene of the story in front that they left today. */
export function sceneLeft(played: Played, today = dayName()) {
  const left = placeLeft(played, today)
  return left?.story === storyFor(played, today) ? left.screen : undefined
}

/** Where the big kite leads. */
export const sceneToPlay = (played: Played = useProgress.getState()) => sceneLeft(played) ?? firstScene(storyFor(played))
