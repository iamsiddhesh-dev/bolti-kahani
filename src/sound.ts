// Small sounds made on the spot, so there is nothing to download.
let audio: AudioContext | undefined
let output: GainNode
let hissSound: AudioBuffer

/** Browsers only allow sound after a tap. */
export function wakeSound() {
  if (audio) return void audio.resume()
  audio = new AudioContext()
  output = audio.createGain()
  output.gain.value = 0.5
  output.connect(audio.createDynamicsCompressor()).connect(audio.destination)

  hissSound = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
  const samples = hissSound.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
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
