import { playVoice, soundIsBack, stopVoice } from './sound'

/** A ready-made file in public/voices, or a new voice made for this child. */
export type Voice = string | Promise<AudioBuffer | undefined>
const files = new Map<string, Promise<AudioBuffer | undefined>>()

const decode = (mp3: ArrayBuffer) => new OfflineAudioContext(1, 1, 24_000).decodeAudioData(mp3)

/** Nothing if there is no such file. Fails only if the network does. */
async function fetchVoice(name: string) {
  const file = await fetch(`/voices/${name}.mp3`)
  if (file.ok) return file.arrayBuffer()
  console.warn(`no voice for ${name}:`, file.status)
}

async function load(name: string) {
  let mp3: ArrayBuffer | undefined
  try {
    mp3 = await fetchVoice(name)
  } catch (problem) {
    files.delete(name) // the internet may come back, so the next one who asks tries again
    console.warn(`no voice for ${name}:`, problem)
  }
  if (!mp3) return
  try {
    return await decode(mp3)
  } catch (problem) {
    // The words are on the screen too, so the story goes on without this voice.
    console.warn(`could not open ${name}:`, problem)
  }
}

function get(name: string) {
  if (!files.has(name)) files.set(name, load(name))
  return files.get(name)!
}

/** Opens an mp3 that came as base64 text. */
export async function openVoice(base64: string) {
  try {
    return await decode(Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0)).buffer)
  } catch (problem) {
    console.warn('could not open a new voice:', problem)
  }
}

/** If this file is really there. */
export const hasVoice = async (name: string) => Boolean(await get(name))

export const loadVoices = (names: string[]) => Promise.all(names.map(get))

let turn = 0
let speaking: Promise<void> = Promise.resolve()
let talking = false
/** Somebody is talking now, or will in a moment. */
export const isTalking = () => talking

/** Settles when what changed on screen can be seen. A hidden page paints nothing, so it doesn't wait for ever. */
function wordsAreSeen() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, LONGEST_PAINT_MS)
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}
/** Longer than any freeze we saw on a busy PC. */
const LONGEST_PAINT_MS = 2_000

/** Says these one after the other. A new voice cuts off the last one, so two never talk at once. */
export function say(...voices: Voice[]) {
  hush()
  const mine = turn
  talking = true
  speaking = (async () => {
    for (const each of voices) {
      const voice = await (typeof each === 'string' ? get(each) : each)
      await soundIsBack()
      // On a slow phone the picture can freeze while the sound goes on. So the words come first.
      await wordsAreSeen()
      if (mine !== turn) return
      if (voice) await playVoice(voice)
      if (mine !== turn) return
    }
    talking = false
  })()
  return speaking
}

/** Settles when nobody is talking. */
export const voicesDone = () => speaking

export function hush() {
  turn++
  talking = false
  stopVoice()
}
