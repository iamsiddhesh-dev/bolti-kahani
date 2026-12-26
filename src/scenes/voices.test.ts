import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { voicesIn, type Story } from './scene'
import * as away from './away/words'
import * as doubt from './doubt/words'
import * as morning from './morning/words'
import * as nobody from './nobody/words'
import * as shout from './shout/words'
import * as truth from './truth/words'

test.each(Object.entries({ morning, shout, truth, nobody, doubt, away }))('%s has a voice file for all its words', (_, words) => {
  const missing = voicesIn(words as unknown as Story).filter((name) => !existsSync(`public/voices/${name}.mp3`))
  expect(missing).toEqual([])
})
