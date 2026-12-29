import { playAt, shine, speakAt, splash } from '../../pond/sounds'
import { note } from '../../sound'
import { T } from './timeline'
import { captions } from './words'

export const playFellSounds = playAt([
  speakAt(0.4, captions.start),
  speakAt(T.you, captions.you),
  { at: T.slip, play: () => note({ from: 900, to: 330, length: 0.75, volume: 0.13 }, 'triangle') },
  { at: T.splash, play: splash },
  speakAt(T.fell, captions.fell),
  speakAt(T.deep, captions.deep),
  { at: T.shine, play: shine },
  { at: T.rise + 0.25, play: () => splash(0.7) },
  speakAt(T.fairy, captions.fairy),
])
