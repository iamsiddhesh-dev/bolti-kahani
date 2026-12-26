import type { Line, Words } from '../scene'

export const captions = {
  bridge: {
    voice: '5-ran',
    en: 'So the boy ran to the village, and came back with the villagers.',
    hi: 'तो लड़का दौड़कर गाँव गया, और गाँव वालों को साथ ले आया।',
  },
  start: {
    voice: '6-start',
    en: 'Now the boy is not alone. Tell the wolf to go!',
    hi: 'अब लड़का अकेला नहीं है। भेड़िये से कहो, जाओ!',
  },
  gone: { voice: '6-gone', en: '“The wolf is gone!”', hi: '“भेड़िया भाग गया!”' },
  well: { voice: '6-well', en: '“Well done!”', hi: '“शाबाश!”' },
  tea: { voice: '6-tea', en: '“Can I drink my tea now?”', hi: '“अब मैं अपनी चाय पी लूँ?”' },
  safe: {
    voice: '6-after',
    en: 'The sheep were safe. And from that day, the boy told the truth.',
    hi: 'भेड़ें बच गईं। और उस दिन से लड़का सच बोलने लगा।',
  },
  bye: {
    voice: '6-end',
    en: 'You told this story in English! See you in a new story!',
    hi: 'तुमने यह कहानी अंग्रेज़ी में सुनाई! नई कहानी में फिर मिलेंगे!',
  },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '6-line',
  hindiVoice: '6-line-hi',
  before: captions.start.voice,
  en: 'Go away, wolf!',
  hi: 'भाग जाओ, भेड़िये!',
  stuck: {
    voice: '6-stuck',
    en: 'The wolf is thinking. Let’s tell him again.',
    hi: 'भेड़िया सोच रहा है। चलो, उससे फिर से कहते हैं।',
  },
}
