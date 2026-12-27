import { dive, playAt, shine, speakAt, splash, wellDone } from '../../pond/sounds'
import { T } from './timeline'
import { captions } from './words'

export const playSilverSounds = playAt([
  { at: T.rise, play: shine },
  { at: T.rise + 0.4, play: () => splash(0.7) },
  speakAt(T.ask, captions.ask),
  { at: T.glad, play: wellDone },
  { at: T.dive + 0.35, play: dive },
])
