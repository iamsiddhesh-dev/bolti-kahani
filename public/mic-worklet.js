// Cuts mic audio into 100 ms chunks of 16-bit samples and hands them to the page.
const CHUNK = 1600

class MicWorklet extends AudioWorkletProcessor {
  constructor() {
    super()
    this.chunk = new Int16Array(CHUNK)
    this.filled = 0
  }

  process(inputs) {
    const input = inputs[0]?.[0]
    if (!input) return true
    for (const sample of input) {
      const clipped = Math.max(-1, Math.min(1, sample))
      this.chunk[this.filled++] = clipped * 32767
      if (this.filled === CHUNK) {
        this.port.postMessage(this.chunk.buffer, [this.chunk.buffer])
        this.chunk = new Int16Array(CHUNK)
        this.filled = 0
      }
    }
    return true
  }
}

registerProcessor('mic-worklet', MicWorklet)
