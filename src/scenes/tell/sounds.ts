import { dive, playAt, speakAt } from '../../pond/sounds'
import { T } from './timeline'
import { captions } from './words'

export const playTellSounds = playAt([
  speakAt(T.hello, captions.hello),
  speakAt(T.tell, captions.tell),
  speakAt(T.look, captions.look),
  { at: T.dive + 0.35, play: dive },
])
