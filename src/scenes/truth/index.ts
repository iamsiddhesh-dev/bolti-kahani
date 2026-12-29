import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageTruth } from './actors'
import { shootTruth } from './camera'
import { playTruthSounds } from './sounds'
import { beatAt, RESTS, T } from './timeline'
import { captions, line } from './words'

/** Scene 3: there is no wolf, so he has to say "It was a joke." */
export const truth: Scene = {
  Screen: StoryScreen,
  stage: stageTruth,
  shoot: shootTruth,
  story: { number: 3, line, captions, times: T, rests: RESTS, beatAt, playSounds: playTruthSounds },
}
