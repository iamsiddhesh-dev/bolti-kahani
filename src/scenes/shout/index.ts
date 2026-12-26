import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageShout } from './actors'
import { shootShout } from './camera'
import { playShoutSounds } from './sounds'
import { beatAt, T } from './timeline'
import { captions, laugh, line } from './words'

/** Scene 2: the boy is bored, so he shouts "Wolf! Wolf!" as a trick. */
export const shout: Scene = {
  Screen: StoryScreen,
  stage: stageShout,
  shoot: shootShout,
  story: { number: 2, line, captions, laugh, times: T, beatAt, playSounds: playShoutSounds },
}
