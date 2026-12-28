import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageMine } from './actors'
import { shootMine } from './camera'
import { playMineSounds } from './sounds'
import { beatAt, T } from './timeline'
import { captions, line } from './words'

/** Scene 5: his own old axe. The child says "Yes, that is mine!", and he goes home with all three. */
export const mine: Scene = {
  Screen: StoryScreen,
  stage: stageMine,
  shoot: shootMine,
  story: { number: 5, line, captions, times: T, beatAt, playSounds: playMineSounds },
}
