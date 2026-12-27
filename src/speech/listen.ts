import { micClosed } from '../sound'
import type { Patience } from './patience'

const SAMPLE_RATE = 16_000
const LAST_WORDS_MS = 6_000 // words once came 5 seconds late

type SarvamEvent = {
  event: string
  utterance_idx?: number
  text?: string
  message?: string
  is_fatal?: boolean
}

type Handlers = {
  onListening: () => void
  /** A voice has started. This comes before any words. */
  onVoice: () => void
  /** Everything heard so far. `isFinal` means the child has paused. */
  onHeard: (text: string, isFinal: boolean) => void
  /** How loud the mic is, 0 to 1. */
  onLoudness: (loudness: number) => void
}

const openMic = () => navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })

/** We may not use the mic, or there is none. False if something else went wrong, like the network. */
export const isMicOff = (problem: unknown) =>
  problem instanceof DOMException && ['NotAllowedError', 'NotFoundError'].includes(problem.name)

function closeMic(stream: MediaStream) {
  if (!stream.active) return
  stream.getTracks().forEach((track) => track.stop())
  micClosed()
}

let isAllowed = false

/** False if the browser remembers the answer, yes or no. Some browsers can't tell, and then it will ask. */
export async function micWillAsk() {
  if (isAllowed) return false
  try {
    return (await navigator.permissions.query({ name: 'microphone' })).state === 'prompt'
  } catch {
    return true
  }
}

/**
 * Asks early, so the browser's question doesn't cover the story later. False if we may not use a mic, or there is none.
 * It may never settle: browsers don't tell us when nobody answers their question.
 */
export async function askForMic() {
  try {
    closeMic(await openMic())
    isAllowed = true
    return true
  } catch {
    return false
  }
}

/** Opens the mic and streams it until the child goes quiet, or stop() is called. */
export function listen(handlers: Handlers, { startMs, quietMs, longestMs }: Patience) {
  let stopped = false
  let endStream = () => {}

  async function run() {
    const stream = await openMic()
    const audio = new AudioContext({ sampleRate: SAMPLE_RATE })
    const timers: number[] = []
    let socket: WebSocket | undefined
    try {
      await audio.audioWorklet.addModule('/mic-worklet.js')
      if (stopped) return
      const source = audio.createMediaStreamSource(stream)
      const worklet = new AudioWorkletNode(audio, 'mic-worklet')
      const server = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/listen`
      const ws = (socket = new WebSocket(server))
      const heard = new Map<number, string>()
      let hasVoice = false

      await new Promise<void>((resolve, reject) => {
        let ending = false
        let quietTimer = 0
        endStream = () => {
          if (ending) return
          ending = true
          source.disconnect()
          closeMic(stream) // now, so no voice of ours plays into an open mic
          handlers.onLoudness(0)
          if (ws.readyState !== WebSocket.OPEN) return resolve()
          ws.send(JSON.stringify({ event: 'end' }))
          timers.push(window.setTimeout(resolve, LAST_WORDS_MS))
        }

        worklet.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
          if (ending || ws.readyState !== WebSocket.OPEN) return
          ws.send(data)
          handlers.onLoudness(loudnessOf(new Int16Array(data)))
        }

        ws.onclose = () => reject(new Error('the speech connection closed'))
        ws.onmessage = ({ data }) => {
          const message: SarvamEvent = JSON.parse(data)
          switch (message.event) {
            case 'session.begin':
              source.connect(worklet)
              timers.push(window.setTimeout(() => hasVoice || endStream(), startMs))
              timers.push(window.setTimeout(endStream, longestMs))
              if (!stopped) handlers.onListening()
              break
            case 'vad.speech_start':
              hasVoice = true
              clearTimeout(quietTimer) // they paused between words, and are speaking again
              if (!stopped) handlers.onVoice()
              break
            case 'transcript.partial':
            case 'transcript.final': {
              const isFinal = message.event === 'transcript.final'
              heard.set(message.utterance_idx ?? 0, message.text ?? '')
              if (!stopped) handlers.onHeard([...heard.values()].join(' '), isFinal)
              if (isFinal) timers.push((quietTimer = window.setTimeout(endStream, quietMs)))
              break
            }
            case 'session.end':
              resolve()
              break
            case 'error':
              if (message.is_fatal !== false) reject(new Error(message.message))
              break
          }
        }
        if (stopped) endStream()
      })
    } finally {
      timers.forEach(clearTimeout)
      socket?.close()
      closeMic(stream)
      await audio.close()
    }
  }

  return {
    /** Settles when the mic is closed. Fails if there was no mic or no connection. */
    done: run(),
    stop() {
      stopped = true
      endStream()
    },
  }
}

const LOUD_VOICE = 0.16

function loudnessOf(samples: Int16Array) {
  let sum = 0
  for (const sample of samples) sum += (sample / 32768) ** 2
  return Math.min(1, Math.sqrt(sum / samples.length) / LOUD_VOICE)
}
