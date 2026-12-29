import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageDoubt } from './actors'
import { shootDoubt } from './camera'
import { playDoubtSounds } from './sounds'
import { beatAt, RESTS, T } from './timeline'
import { captions, talk } from './words'

/** Scene 5: Dada ji doubts the boy, and the child wins him over in their own words. */
export const doubt: Scene = {
  Screen: StoryScreen,
  stage: stageDoubt,
  shoot: shootDoubt,
  story: { number: 5, talk, captions, times: T, rests: RESTS, beatAt, playSounds: playDoubtSounds },
}
