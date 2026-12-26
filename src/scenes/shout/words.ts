import type { Line, Words } from '../scene'

export const captions = {
  intro: { voice: '2-start', en: 'The boy was bored.', hi: 'लड़का ऊब गया था।' },
  idea: { voice: '2-trick', en: '“I will play a trick!”', hi: '“चलो, एक शरारत करते हैं!”' },
  coming: { voice: '2-coming', en: '“We are coming!”', hi: '“हम आ रहे हैं!”' },
  wolf: {
    voice: '2-after',
    en: 'There was no wolf. But someone heard him…',
    hi: 'भेड़िया था ही नहीं। पर किसी ने सुन लिया…',
  },
} satisfies Record<string, Words>

export const laugh = '2-laugh'

export const line: Line = {
  voice: '2-line',
  hindiVoice: '2-line-hi',
  before: [captions.intro.voice, captions.idea.voice],
  en: 'Wolf! Wolf!',
  hi: 'भेड़िया! भेड़िया!',
  stuck: {
    voice: '2-stuck',
    en: 'Take a big breath. Let’s try again.',
    hi: 'लंबी साँस लो। चलो, फिर से बोलते हैं।',
  },
}
