import type { FreeTalk, Words } from '../scene'

const nowWhat = 'Now, what did you see?'

export const captions = {
  start: {
    voice: '5-start',
    en: 'The boy ran to the village. Dada ji was drinking his tea.',
    hi: 'लड़का दौड़कर गाँव गया। दादा जी चाय पी रहे थे।',
  },
  again: { voice: '5-again', en: '“You again? Is it another joke?”', hi: '“तुम फिर से? क्या यह एक और मज़ाक है?”' },
  tell: {
    voice: '5-tell',
    en: 'He does not believe you. Tell him what you saw! Use your own words.',
    hi: 'उन्हें यकीन नहीं है। उन्हें बताओ, तुमने क्या देखा! अपने शब्दों में।',
  },
  believe: { voice: '5-believe', en: '“I believe you!”', hi: '“मुझे तुम पर यकीन है!”' },
  go: { voice: '5-go', en: '“Everyone, come to the hill!”', hi: '“सब लोग, पहाड़ी पर चलो!”' },
  done: {
    voice: '5-done',
    en: 'You did it! You used your own words!',
    hi: 'वाह! तुमने अपने शब्दों में बताया!',
  },
} satisfies Record<string, Words>

export const talk: FreeTalk = {
  opening: { voice: captions.again.voice, en: 'You again? Is it another joke?', hi: 'तुम फिर से? क्या यह एक और मज़ाक है?' },
  hindiVoice: '5-tell-hi',
  hmm: { voice: '5-hmm', en: 'Hmm…', hi: 'हम्म…' },
  stuck: { voice: '5-stuck', en: 'Take your time. You can say:', hi: 'आराम से सोचो। ऐसे बोलो:' },
  line: { voice: '5-line', en: 'The wolf is here!', hi: 'भेड़िया आ गया!' },
  recorded: {
    tellMore: [
      { voice: '5-tell-more', en: 'Hmm! Tell me more. What did you see?', hi: 'हम्म! और बताओ। तुमने क्या देखा?' },
    ],
    nowWhat: [{ voice: '5-now-what', en: nowWhat, hi: 'अब बताओ, तुमने क्या देखा?' }],
    kindWords: [
      { voice: '5-kind', en: `Kind words, please, beta! ${nowWhat}`, hi: 'प्यार से बोलो, बेटा! अब बताओ, तुमने क्या देखा?' },
    ],
    keepSafe: [
      {
        voice: '5-safe',
        en: `Keep your name and home safe, beta. ${nowWhat}`,
        hi: 'अपना नाम और घर का पता सबको मत बताना, बेटा। अब बताओ, तुमने क्या देखा?',
      },
    ],
    soundsHard: ['5-hard', '5-hard-hi'].map((voice) => ({
      voice,
      en: 'That sounds hard, beta. Please tell a grown-up you trust.',
      hi: 'यह तो बहुत मुश्किल है, बेटा। किसी बड़े को बताओ, जिस पर तुम्हें भरोसा है।',
    })),
    yourFace: [{ voice: '5-face', en: 'Your face says it is true.', hi: 'तुम्हारा चेहरा कहता है, यह सच है।' }],
  },
}
