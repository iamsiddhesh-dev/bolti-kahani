import type { FairyRecorded } from '../../../server/fairy'
import type { FreeTalk, Words } from '../scene'

const hard = 'That sounds hard, beta. Please tell a grown-up you trust.'
const looksLike: Words = { voice: 'w2-looks', en: 'What does your axe look like?' }

export const captions = {
  hello: { voice: 'w2-hello', en: '“Hello! I live in this water. What happened?”' },
  tell: { voice: 'w2-tell', told: true, en: 'Please tell her what happened, in English. Use your own words.' },
  look: { voice: 'w2-look', en: '“I understand. Wait here, I will look for it!”' },
} satisfies Record<string, Words>

export const talk: FreeTalk = {
  path: '/fairy',
  opening: captions.hello,
  hmm: { voice: 'w2-hmm', en: 'Hmm…' },
  parts: [
    {
      idea: { voice: 'w2-idea-fell', en: 'You can say: My axe fell into the water!' },
      ideaLine: { voice: '', en: 'My axe fell into the water!' },
      line: { voice: 'w2-line-fell', en: 'My axe fell!' },
    },
    {
      ask: looksLike,
      idea: { voice: 'w2-idea-old', en: 'You can say: It is old and brown!' },
      ideaLine: { voice: '', en: 'It is old and brown!' },
      line: { voice: 'w2-line-old', en: 'It is old!' },
    },
  ],
  // The same words as in the wolf story.
  stuck: { voice: '5-stuck', told: true, en: 'Take your time. You can say:' },
  recorded: {
    looksLike: [looksLike],
    soWhat: [{ voice: 'w2-so-what', en: 'So, what happened?' }],
    stayThere: [{ voice: 'w2-stay', en: 'No, no! Stay there. The water is deep!' }],
    kindWords: [{ voice: 'w2-kind', en: 'Kind words, please, beta!' }],
    keepSafe: [{ voice: 'w2-safe', en: 'Keep your name and home safe, beta.' }],
    // Too important to miss, so she says it again in the child's own language.
    soundsHard: [
      { voice: 'w2-hard', en: hard },
      { voice: 'w2-hard', en: hard, told: 'always' },
    ],
  } satisfies Record<FairyRecorded, Words[]>,
  // “I understand” comes right after the second part, and fits after any words.
  offline: ({ part }) => ({ believes: part > 1, fits: true, recorded: part > 1 ? [] : ['looksLike'] }),
}
