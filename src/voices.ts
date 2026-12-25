import { playVoice, soundIsBack, stopVoice } from './sound'

// The voices are ready-made files in public/voices, so playing the game never makes new ones.
const files = new Map<string, Promise<AudioBuffer | undefined>>()

async function load(name: string) {
  try {
    const file = await fetch(`/voices/${name}.mp3`)
    if (!file.ok) throw new Error(`${file.status}`)
    return await new OfflineAudioContext(1, 1, 24_000).decodeAudioData(await file.arrayBuffer())
  } catch (problem) {
    // The words are on the screen too, so the story goes on without this voice.
    console.warn(`no voice for ${name}:`, problem)
  }
}

function get(name: string) {
  if (!files.has(name)) files.set(name, load(name))
  return files.get(name)!
}

export const loadVoices = (names: string[]) => Promise.all(names.map(get))

let turn = 0
let speaking: Promise<void> = Promise.resolve()

/** Says these one after the other. A new voice cuts off the last one, so two never talk at once. */
export function say(...names: string[]) {
  hush()
  const mine = turn
  speaking = (async () => {
    for (const name of names) {
      const voice = await get(name)
      await soundIsBack()
      if (mine !== turn) return
      if (voice) await playVoice(voice)
      if (mine !== turn) return
    }
  })()
  return speaking
}

/** Settles when nobody is talking. */
export const voicesDone = () => speaking

export function hush() {
  turn++
  stopVoice()
}
