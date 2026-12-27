import type { StoryId } from '../story'
import { away } from './away'
import { doubt } from './doubt'
import { fell } from './fell'
import { gold } from './gold'
import { home } from './home'
import { mine } from './mine'
import { nobody } from './nobody'
import { morning } from './morning'
import type { Scene } from './scene'
import { shout } from './shout'
import { silver } from './silver'
import { tell } from './tell'
import { truth } from './truth'

/** Every story, with its scenes in order. A new scene is one folder and one line here. */
const wolf = { morning, shout, truth, nobody, doubt, away }
const woodcutter = { fell, tell, gold, silver, mine }

export const SCENES = { home, ...wolf, ...woodcutter }
export type Screen = keyof typeof SCENES

const namesIn = (story: object) => Object.keys(story) as Screen[]
const STORY_SCENES: Record<StoryId, Screen[]> = { wolf: namesIn(wolf), woodcutter: namesIn(woodcutter) }

export const scenesOf = (story: StoryId) => STORY_SCENES[story]
export const firstScene = (story: StoryId) => STORY_SCENES[story][0]
/** Which story a scene is in. The first screen is in none. */
export const storyWith = (name: Screen) => (Object.keys(STORY_SCENES) as StoryId[]).find((id) => STORY_SCENES[id].includes(name))
export function sceneAfter(name: Screen): Screen | undefined {
  const story = storyWith(name)
  return story && STORY_SCENES[story][STORY_SCENES[story].indexOf(name) + 1]
}
export const storyOf = (name: Screen) => (SCENES[name] as Scene).story
