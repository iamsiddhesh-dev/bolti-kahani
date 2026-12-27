import type { Recorded } from '../../../server/villager'
import type { FreeTalk, Words } from '../scene'

const hard = 'That sounds hard, beta. Please tell a grown-up you trust.'

export const captions = {
  start: { voice: '5-start', told: true, en: 'The boy ran to the village. Dada ji was drinking his tea.' },
  again: { voice: '5-again', en: '“You again? Is it another joke?”' },
  tell: {
    voice: '5-tell',
    told: true,
    en: 'He does not believe you. Please tell him what you saw! Use your own words.',
  },
  believe: { voice: '5-believe', en: '“I believe you!”' },
  go: { voice: '5-go', en: '“Everyone, come to the hill!”' },
  done: { voice: '5-done', told: true, en: 'You did it! You used your own words!' },
} satisfies Record<string, Words>

export const talk: FreeTalk = {
  path: '/villager',
  opening: captions.again,
  hmm: { voice: '5-hmm', en: 'Hmm…' },
  parts: [
    {
      idea: { voice: '5-idea', en: 'You can say: The wolf is near my sheep!' },
      ideaLine: { voice: '', en: 'The wolf is near my sheep!' },
      line: { voice: '5-line', en: 'The wolf is here!' },
    },
  ],
  stuck: { voice: '5-stuck', told: true, en: 'Take your time. You can say:' },
  recorded: {
    tellMore: [{ voice: '5-tell-more', en: 'Hmm! Tell me more. What did you see?' }],
    nowWhat: [{ voice: '5-now-what', en: 'Now, what did you see?' }],
    kindWords: [{ voice: '5-kind', en: 'Kind words, please, beta!' }],
    keepSafe: [{ voice: '5-safe', en: 'Keep your name and home safe, beta.' }],
    // Too important to miss, so he says it again in the child's own language.
    soundsHard: [
      { voice: '5-hard', en: hard },
      { voice: '5-hard', en: hard, told: 'always' },
    ],
    yourFace: [{ voice: '5-face', en: 'Your face says it is true.' }],
  } satisfies Record<Recorded, Words[]>,
  offline({ turn, tries }) {
    const believes = turn > 1 || tries > 0
    return { believes, fits: true, recorded: [believes ? 'yourFace' : 'tellMore'] }
  },
}
