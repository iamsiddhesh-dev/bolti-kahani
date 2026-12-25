const SAMPLE_RATE = 16_000
const MAX_LISTEN_MS = 8_000
const QUIET_AFTER_FINAL_MS = 2_000
const LAST_WORDS_MS = 3_000

type SarvamEvent = {
  event: string
  utterance_idx?: number
  text?: string
  code?: string | number
  message?: string
  is_fatal?: boolean
}

type Handlers = {
  onListening: () => void
  onHeard: (text: string) => void
  /** True once the whole line is heard, so the mic can close. */
  isComplete: () => boolean
}

/** Opens the mic and streams it until the line is said, or the child goes quiet. */
export function listen(handlers: Handlers) {
  let finish = () => {}

  const done = (async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
    const audio = new AudioContext({ sampleRate: SAMPLE_RATE })
    const heard = new Map<number, string>()
    const timers: number[] = []
    let socket: WebSocket | undefined

    try {
      await audio.audioWorklet.addModule('/mic-worklet.js')
      const mic = new AudioWorkletNode(audio, 'mic-worklet')
      const source = audio.createMediaStreamSource(stream)
      const ws = new WebSocket(`ws://${location.host}/listen`)
      socket = ws

      await new Promise<void>((resolve, reject) => {
        let ending = false
        finish = () => {
          if (ending) return
          ending = true
          source.disconnect()
          if (ws.readyState !== WebSocket.OPEN) return resolve()
          ws.send(JSON.stringify({ event: 'end' }))
          timers.push(window.setTimeout(resolve, LAST_WORDS_MS))
        }

        mic.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
          if (!ending && ws.readyState === WebSocket.OPEN) ws.send(data)
        }

        ws.onclose = () => reject(new Error('the speech connection closed'))
        ws.onmessage = ({ data }) => {
          const message: SarvamEvent = JSON.parse(data)
          switch (message.event) {
            case 'session.begin':
              source.connect(mic)
              timers.push(window.setTimeout(finish, MAX_LISTEN_MS))
              handlers.onListening()
              break
            case 'transcript.partial':
            case 'transcript.final':
              heard.set(message.utterance_idx ?? 0, message.text ?? '')
              handlers.onHeard([...heard.values()].join(' '))
              if (message.event === 'transcript.final') {
                const wait = handlers.isComplete() ? 0 : QUIET_AFTER_FINAL_MS
                timers.push(window.setTimeout(finish, wait))
              }
              break
            case 'session.end':
              resolve()
              break
            case 'error':
              if (message.is_fatal !== false) reject(new Error(message.message))
              break
          }
        }
      })
    } finally {
      timers.forEach(clearTimeout)
      socket?.close()
      stream.getTracks().forEach((track) => track.stop())
      await audio.close()
    }
  })()

  return { done, stop: () => finish() }
}
