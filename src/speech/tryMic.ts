import { micClosed } from '../sound'
import { setLoudness } from './voice'

const LISTEN_MS = 5_000
const LOOK_EVERY_MS = 50
/** The same as in listen.ts, so the petals move as much as in the story. */
const LOUD_VOICE = 0.16
/** A room is quieter than this, 0 to 1. */
const VOICE_FROM = 0.15
/** A tap or a knock is shorter than this many looks. */
const VOICE_LOOKS = 4

export type MicAnswer = 'works' | 'quiet' | 'blocked' | 'stopped'
type Handlers = { onOpen: () => void; onVoice: () => void }

let stop = () => {}

/** Shuts the mic at once. */
export const stopTryMic = () => stop()

/** Opens the mic for a moment to see if it hears a voice. The sound never leaves the browser. */
export async function tryMic({ onOpen, onVoice }: Handlers): Promise<MicAnswer> {
  stopTryMic()
  let stopped = false
  let finish = () => {}
  stop = () => {
    stopped = true
    finish()
  }

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
  } catch {
    return stopped ? 'stopped' : 'blocked'
  }
  const audio = new AudioContext()
  let looks = 0
  let looking = 0
  let ending = 0
  try {
    if (stopped) return 'stopped' // they left while the browser was asking
    const meter = audio.createAnalyser()
    const samples = new Float32Array(meter.fftSize)
    audio.createMediaStreamSource(stream).connect(meter)
    onOpen()
    await new Promise<void>((resolve) => {
      finish = resolve
      ending = window.setTimeout(resolve, LISTEN_MS)
      looking = window.setInterval(() => {
        meter.getFloatTimeDomainData(samples)
        const loudness = loudnessOf(samples)
        setLoudness(loudness)
        if (loudness > VOICE_FROM && ++looks === VOICE_LOOKS) onVoice()
      }, LOOK_EVERY_MS)
    })
  } finally {
    clearTimeout(ending)
    clearInterval(looking)
    setLoudness(0)
    stream.getTracks().forEach((track) => track.stop())
    micClosed()
    await audio.close()
  }
  if (stopped) return 'stopped'
  return looks >= VOICE_LOOKS ? 'works' : 'quiet'
}

function loudnessOf(samples: Float32Array) {
  const power = samples.reduce((sum, sample) => sum + sample ** 2, 0) / samples.length
  return Math.min(1, Math.sqrt(power) / LOUD_VOICE)
}
