import { voicesOf, type Line, type Words } from '../scene'

/** This scene is spoken in both languages, so every child knows what the story is and what to do. */
export const captions = {
  village: {
    voice: '1-village',
    hindiVoice: '1-village-hi',
    en: 'This is a small village. And this is a boy.',
    hi: 'यह एक छोटा सा गाँव है। और यह है एक लड़का।',
  },
  everyDay: {
    voice: '1-every-day',
    hindiVoice: '1-every-day-hi',
    en: 'Every day, he takes his sheep up the hill.',
    hi: 'वह रोज़ अपनी भेड़ों को पहाड़ी पर ले जाता है।',
  },
  you: {
    voice: '1-you',
    hindiVoice: '1-you-hi',
    en: 'Today, you are the boy! When you speak, the story moves.',
    hi: 'आज वह लड़का तुम हो! तुम बोलोगे, तो कहानी आगे बढ़ेगी।',
  },
  far: {
    voice: '1-start',
    hindiVoice: '1-start-hi',
    en: 'The sheep went too far. Call them!',
    hi: 'भेड़ें बहुत दूर चली गईं। उन्हें बुलाओ!',
  },
  after: {
    voice: '1-after',
    hindiVoice: '1-after-hi',
    en: 'Here they come! Even the sleepy one.',
    hi: 'देखो, सब भेड़ें आ गईं! जो सो रही थी, वह भी!',
  },
  alone: {
    voice: '1-alone',
    hindiVoice: '1-alone-hi',
    en: 'All day, only sheep. No friends. No games.',
    hi: 'सारा दिन बस भेड़ें। न दोस्त, न खेल।',
  },
} satisfies Record<string, Words>

export const line: Line = {
  voice: '1-line',
  hindiVoice: '1-line-hi',
  before: voicesOf(captions.far),
  en: 'Come here!',
  hi: 'इधर आओ!',
  stuck: {
    voice: '1-stuck',
    en: 'The sheep are still eating. Let’s call again.',
    hi: 'भेड़ें अभी भी खा रही हैं। चलो, फिर से बुलाते हैं।',
  },
}
