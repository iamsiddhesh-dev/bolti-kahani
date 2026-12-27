import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageTell } from './actors'
import { shootTell } from './camera'
import { playTellSounds } from './sounds'
import { beatAt, T } from './timeline'
import { captions, talk } from './words'

/** Scene 2: the child tells the fairy what happened and what the axe looks like, in their own words. */
export const tell: Scene = {
  Screen: StoryScreen,
  stage: stageTell,
  shoot: shootTell,
  story: { number: 2, talk, captions, times: T, beatAt, playSounds: playTellSounds },
}
