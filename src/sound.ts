// Small sounds made on the spot, and the way the voices are played.
let audio: AudioContext | undefined
let output: GainNode
let meter: AnalyserNode
let loudspeaker: AudioNode
let hissSound: AudioBuffer

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Browsers only allow sound after a tap. On a phone the finger must be lifted first, so call this from
 * a click. Settles when sound can play, or soon after if it can't.
 */
export async function wakeSound() {
  audio ??= openSound()
  await Promise.race([audio.resume(), wait(1500)])
}

/** Android loses about a second of sound after the mic closes. Measured on a Poco X3 Pro: 1 s was enough. */
const LOST_MS = /Android/.test(navigator.userAgent) ? 1200 : 0
let soundIsBackAt = 0

export function micClosed() {
  soundIsBackAt = performance.now() + LOST_MS
}

/** Wait for this before anything that must be heard from its first word. */
export async function soundIsBack() {
  const left = soundIsBackAt - performance.now()
  if (left > 0) await wait(left)
}

function openSound() {
  const audio = new AudioContext()
  output = audio.createGain()
  output.gain.value = 0.5
  loudspeaker = audio.createDynamicsCompressor()
  loudspeaker.connect(audio.destination)
  output.connect(loudspeaker)
  meter = audio.createAnalyser()
  meter.fftSize = 512

  hissSound = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
  const samples = hissSound.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  return audio
}

type Slide = { from: number; to?: number; length: number; volume: number; delay?: number }

/** A note that can slide from one pitch to another. */
export function note({ from, to = from, length, volume, delay = 0 }: Slide, wave: OscillatorType = 'sine') {
  if (!audio) return
  const start = audio.currentTime + delay
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(from, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  oscillator.connect(gain).connect(output)
  oscillator.start(start)
  oscillator.stop(start + length + 0.02)
}

/** A rush of air: wind, feet and the edge of a drum. */
export function hiss({ from, to = from, length, volume, delay = 0 }: Slide) {
  if (!audio) return
  const start = audio.currentTime + delay
  const source = audio.createBufferSource()
  const filter = audio.createBiquadFilter()
  const gain = audio.createGain()
  source.buffer = hissSound
  filter.type = 'bandpass'
  filter.Q.value = 0.9
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  source.connect(filter).connect(gain).connect(output)
  source.start(start)
  source.stop(start + length)
}

export function bell(pitch: number, volume: number, delay = 0) {
  note({ from: pitch, to: pitch * 0.998, length: 0.7, volume, delay })
  note({ from: pitch * 2.76, to: pitch * 2.75, length: 0.3, volume: volume * 0.3, delay })
}

/** The low side of a dhol. */
export function dholLow(volume: number) {
  note({ from: 150, to: 62, length: 0.24, volume: 0.75 * volume })
  hiss({ from: 320, length: 0.05, volume: 0.18 * volume })
}

/** The high side of a dhol. */
export function dholHigh(volume: number) {
  note({ from: 520, to: 380, length: 0.07, volume: 0.2 * volume }, 'triangle')
  hiss({ from: 2400, length: 0.06, volume: 0.28 * volume })
}

let stopSpeaking = () => {}
type Playing = { began: number; length: number; isOver?: true }
let playing: Playing | undefined

/** The last voice, how many seconds of it were heard, and how long it is. Nothing if it was stopped, or if sound is asleep. */
export function voicePlaying() {
  if (audio?.state !== 'running' || !playing) return
  const { began, length, isOver = false } = playing
  return { voice: playing, seconds: isOver ? length : Math.min(audio.currentTime - began, length), length, isOver }
}

/** Settles when the voice ends or is stopped. */
export function playVoice(voice: AudioBuffer) {
  stopSpeaking()
  return new Promise<void>((resolve) => {
    if (!audio) return resolve()
    const source = audio.createBufferSource()
    source.buffer = voice
    source.connect(loudspeaker)
    source.connect(meter)
    const mine: Playing = (playing = { began: audio.currentTime, length: voice.duration })
    // A phone can put sound to sleep, and the story must not wait for it for ever. But on a busy computer the voice only stops
    // for a moment, so it may go on as long as something of it was heard since the last look.
    let latest: ReturnType<typeof setTimeout>
    let heard = 0
    function look() {
      const now = audio!.currentTime - mine.began
      if (now >= voice.duration || now <= heard) return end()
      heard = now
      lookLater()
    }
    function lookLater() {
      latest = setTimeout(look, (voice.duration - heard) * 1000 + 700)
    }
    function end() {
      mine.isOver = true
      finish()
    }
    function finish() {
      clearTimeout(latest)
      if (playing === mine && !mine.isOver) playing = undefined
      source.disconnect()
      resolve()
    }
    lookLater()
    source.onended = end
    stopSpeaking = finish
    source.start()
  })
}

const moment = new Float32Array(512)
/** How loud the voice playing now is, 0 to 1. Mouths follow it. */
export function voiceLoudness() {
  if (!audio) return 0
  meter.getFloatTimeDomainData(moment)
  const power = moment.reduce((sum, sample) => sum + sample ** 2, 0) / moment.length
  return Math.min(1, Math.sqrt(power) * 4)
}

export const stopVoice = () => stopSpeaking()
