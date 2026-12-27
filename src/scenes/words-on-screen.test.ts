import { expect, test, vi } from 'vitest'
import { SCENES, type Screen } from '.'
import { narrated, type Scene } from './scene'

const { said } = vi.hoisted(() => ({ said: [] as string[][] }))
vi.mock('../voices', () => ({ say: (...voices: string[]) => void said.push(voices), hush() {}, isTalking: () => false }))

const FRAME = 1 / 60

test.each(Object.keys(SCENES) as Screen[])('in %s, a voice starts only when its own words are on screen', (screen) => {
  const { story } = SCENES[screen] as Scene
  if (!story) return
  const heard = new Set<string>()
  for (let t = 0; t < story.times.end; t += FRAME) {
    said.length = 0
    story.playSounds(t, t + FRAME)
    const caption = story.captions[story.beatAt(t + FRAME)]
    for (const voices of said) {
      if (voices[0] === story.laugh) continue
      expect(voices, `at ${t.toFixed(1)} s`).toEqual([caption && narrated(caption)])
      heard.add(voices[0])
    }
  }
  expect([...heard].sort()).toEqual(Object.values(story.captions).map(narrated).sort())
})
