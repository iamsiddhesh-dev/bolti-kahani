import { shootOffer, stageOffer } from '../../pond/offer'
import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { playGoldSounds } from './sounds'
import { beatAt, T } from './timeline'
import { captions, line } from './words'

/** Scene 3: she brings a gold axe, and the child tells her the truth: "No, it is not mine." */
export const gold: Scene = {
  Screen: StoryScreen,
  stage: (company) => stageOffer(company, 'gold', T),
  shoot: shootOffer(T),
  story: { number: 3, line, captions, times: T, beatAt, playSounds: playGoldSounds },
}
