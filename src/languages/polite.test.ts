import { expect, test } from 'vitest'
import { bn } from './bn'
import { gu } from './gu'
import { hi } from './hi'
import type { English, Translations } from '.'
import { mr } from './mr'
import { ta } from './ta'

/** Words for talking to family. The storyteller and every screen say आप, तुम्ही, আপনি, நீங்கள் and તમે. */
const FAMILY: [string, Translations, string][] = [
  ['Hindi', hi, 'तू तुम तुम्हें तुमने तुम्हारा तुम्हारी तुम्हारे चलो बोलो सुनो देखो बताओ बुलाओ रुको सोचो करो खेलो दबाओ खोलो दिखाओ बढ़ो लो दो जाँचो आओ कहो'],
  ['Marathi', mr, 'तू तुला तुझा तुझी तुझं तुझे तुझ्या चल बोल ऐक बघ सांग मार बोलाव थांब हो घे कर खेळ दाखव म्हण उघड तपास'],
  ['Bengali', bn, 'তুমি তোমার তোমাকে চলো বলো শোনো দেখো ডাকো দাঁড়াও হও ভাবো করো খেলো দাও নাও খোলো দেখাও খেলবে পাবে এসো'],
  ['Tamil', ta, 'நீ நீதான் உன் உனக்கு உனக்காகக் வா சொல் பேசு கேள் பார் கூப்பிடு பொறு தயாராகு யோசி செய் விளையாடு தொடு காட்டு பகிர் இயக்கு திற தொடர்'],
  ['Gujarati', gu, 'તું તને તેં તારો તારી તારું તારાં તારા ચાલ બોલ સાંભળ બોલાવ થોભ થા લે કર રમ બતાવ દબાવ ખોલ વિચાર તપાસ કહે વધ દે'],
]

/** Dada ji and the villagers talk to the boy like family, and what they say stands in quotes. The rest of his words are here. */
const DADA_JI: English[] = [
  'You can say: The wolf is near my sheep!',
  'Hmm! Tell me more. What did you see?',
  'Now, what did you see?',
  'Kind words, please, beta!',
  'Keep your name and home safe, beta.',
  'That sounds hard, beta. Please tell a grown-up you trust.',
  'Your face says it is true.',
]
/** What the child calls out to the sheep, the village and the wolf. */
const CHILD: English[] = ['Come here!', 'Help! Help!', 'Go away, wolf!']
/** Here the Marathi word is “game”, and the Gujarati one is about the child, not to them. */
const FINE: English[] = ['All day, only sheep. No friends. No games.', 'The child acts in a story and speaks whole sentences.']
/** The boy thinks this, but it is the storyteller who says it. */
const THOUGHT: English = '“I will play a trick!”'
const isFine = (en: string) =>
  (en.startsWith('“') && en !== THOUGHT) || [...DADA_JI, ...CHILD, ...FINE].includes(en as English)

test.each(FAMILY)('the storyteller and the screens are polite in %s', (_, words, family) => {
  const names = new Set(family.split(' '))
  const rude = Object.entries(words).filter(
    ([en, text]) => !isFine(en) && text.split(/[^\p{L}\p{M}]+/u).some((word) => names.has(word)),
  )
  expect(rude).toEqual([])
})
