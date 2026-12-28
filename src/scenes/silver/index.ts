import { shootOffer, stageOffer } from '../../pond/offer'
import { StoryScreen } from '../../ui/StoryScreen'
import type { Scene } from '../scene'
import { playSilverSounds } from './sounds'
import { beatAt, T } from './timeline'
import { captions, line } from './words'

/** Scene 4: a silver axe. The child says the same line again, now without hearing it first. */
export const silver: Scene = {
  Screen: StoryScreen,
  stage: (company) => stageOffer(company, 'silver', T),
  shoot: shootOffer(T),
  story: { number: 4, line, captions, times: T, beatAt, playSounds: playSilverSounds },
}
