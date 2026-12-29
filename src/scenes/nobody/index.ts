import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageNobody } from './actors'
import { shootNobody } from './camera'
import { playNobodySounds } from './sounds'
import { beatAt, RESTS, T } from './timeline'
import { captions, line } from './words'

/** Scene 4: a real wolf comes. He calls "Help! Help!", and nobody believes him. */
export const nobody: Scene = {
  Screen: StoryScreen,
  stage: stageNobody,
  shoot: shootNobody,
  story: { number: 4, line, captions, times: T, rests: RESTS, beatAt, playSounds: playNobodySounds },
}
