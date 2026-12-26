import type { Line, Words } from '../scene'

export const captions = {
  ask: { voice: '3-where', en: '“Where is the wolf?”', hi: '“भेड़िया कहाँ है?”' },
  truth: { voice: '3-start', en: 'Uh-oh! Tell them the truth.', hi: 'अरे! इन्हें सच बता दो।' },
  ran: { voice: '3-ran', en: '“A joke? I ran all the way!”', hi: '“मज़ाक? मैं इतनी दूर दौड़कर आया!”' },
  tea: { voice: '3-tea', en: '“And my tea is cold now!”', hi: '“और मेरी चाय भी ठंडी हो गई!”' },
  leave: {
    voice: '3-after',
    en: 'They were not happy. They all went home.',
    hi: 'वे खुश नहीं थे। सब घर चले गए।',
  },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '3-line',
  hindiVoice: '3-line-hi',
  before: [captions.truth.voice],
  en: 'It was a joke.',
  hi: 'यह तो मज़ाक था।',
  stuck: {
    voice: '3-stuck',
    en: 'They are waiting. Let’s tell them.',
    hi: 'वे रुके हुए हैं। चलो, उन्हें बताते हैं।',
  },
}
