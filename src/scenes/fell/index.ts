import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { stageFell } from './actors'
import { shootFell } from './camera'
import { playFellSounds } from './sounds'
import { beatAt, T } from './timeline'
import { captions, line } from './words'

/** The Honest Woodcutter, scene 1: his axe falls into the water, and the child calls "Please help me!". */
export const fell: Scene = {
  Screen: StoryScreen,
  stage: stageFell,
  shoot: shootFell,
  story: { number: 1, line, captions, times: T, beatAt, playSounds: playFellSounds },
}
