import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageMorning } from './actors'
import { shootMorning } from './camera'
import { playMorningSounds } from './sounds'
import { beatAt, RESTS, T } from './timeline'
import { captions, line } from './words'

/** Scene 1: who the boy is, and how the story moves. The child calls the sheep with "Come here!". */
export const morning: Scene = {
  Screen: StoryScreen,
  stage: stageMorning,
  shoot: shootMorning,
  story: { number: 1, line, captions, times: T, rests: RESTS, beatAt, playSounds: playMorningSounds },
}
