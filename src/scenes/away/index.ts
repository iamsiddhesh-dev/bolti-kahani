import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageAway } from './actors'
import { shootAway } from './camera'
import { playAwaySounds } from './sounds'
import { beatAt, T } from './timeline'
import { captions, line } from './words'

/** Scene 6: the village stands behind him, and he sends the wolf away. */
export const away: Scene = {
  Screen: StoryScreen,
  stage: stageAway,
  shoot: shootAway,
  story: { number: 6, line, captions, times: T, beatAt, playSounds: playAwaySounds },
}
