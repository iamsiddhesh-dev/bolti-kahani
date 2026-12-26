import type { Line, Words } from '../scene'

export const captions = {
  start: {
    voice: '4-start',
    en: 'Look! Now there is a real wolf! Call the village!',
    hi: 'देखो! अब सच में भेड़िया आ गया! गाँव वालों को बुलाओ!',
  },
  ask: { voice: '4-wolf', en: '“Is it a wolf?”', hi: '“क्या भेड़िया आया है?”' },
  joke: { voice: '4-joke', en: '“No, no. It is a joke again.”', hi: '“अरे नहीं। फिर से मज़ाक है।”' },
  quiet: {
    voice: '4-after',
    en: 'You called so well! But nobody came. They thought it was a joke.',
    hi: 'तुमने बहुत अच्छे से बुलाया! पर कोई नहीं आया। उन्हें लगा यह मज़ाक है।',
  },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '4-line',
  hindiVoice: '4-line-hi',
  before: [captions.start.voice],
  en: 'Help! Help!',
  hi: 'बचाओ! बचाओ!',
  stuck: {
    voice: '4-stuck',
    en: 'This wolf is very slow. We have time. Let’s call again.',
    hi: 'यह भेड़िया बहुत धीरे चलता है। अभी समय है। चलो, फिर से बुलाते हैं।',
  },
}
