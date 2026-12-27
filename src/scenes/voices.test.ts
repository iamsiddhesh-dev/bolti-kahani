import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { LANGUAGES } from '../languages'
import * as home from '../pages/homeWords'
import * as howto from '../pages/howtoWords'
import { ask, hello, nameVoice } from '../pages/welcomeWords'
import { useProgress } from '../progress'
import { coachVoices } from '../speech/coach'
import * as away from './away/words'
import * as doubt from './doubt/words'
import * as fell from './fell/words'
import * as gold from './gold/words'
import * as mine from './mine/words'
import * as morning from './morning/words'
import * as nobody from './nobody/words'
import { narrated, voicesIn, type Story, type Words } from './scene'
import * as shout from './shout/words'
import * as silver from './silver/words'
import * as tell from './tell/words'
import * as truth from './truth/words'

const wolf = { morning, shout, truth, nobody, doubt, away }
const woodcutter = { fell, tell, gold, silver, mine }

const choices = LANGUAGES.flatMap(({ code }) => (['calm', 'playful'] as const).map((narrator) => [code, narrator] as const))

test.each(choices)('there is a voice file for all words in %s, %s', (language, narrator) => {
  useProgress.setState({ language, narrator })
  const pages = [...Object.values<Words>({ ...home, ...howto, hello, ask }).map(narrated), nameVoice(language)]
  const names = [...Object.values(wolf).flatMap((words) => voicesIn(words as unknown as Story)), ...pages, ...coachVoices()]
  const missing = names.filter((name) => !existsSync(`public/voices/${name}.mp3`))
  expect(missing).toEqual([])
})

test.todo('the woodcutter’s voices are recorded')

test('the narrator speaks only the picked language, and the people only English', () => {
  useProgress.setState({ language: 'mr' })
  const captions = Object.values({ ...wolf, ...woodcutter }).flatMap((words) => Object.values<Words>(words.captions))
  // What the people say stands in quotes. The trick is the boy's own thought, and the narrator tells it.
  const wrong = captions.filter((words) => narrated(words).startsWith('mr/') === (words.en.startsWith('“') && words.voice !== '2-trick'))
  expect(wrong).toEqual([])
})
