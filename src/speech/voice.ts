/** How loud the child is, 0 to 1. The flower and the boy read it every frame, so it is not React state. */
export const voice = { level: 0 }

let loudness = 0
export function setLoudness(value: number) {
  loudness = value
}

/** The mic reports ten times a second. This makes it move smoothly between reports. */
export function followVoice(dt: number) {
  voice.level += (loudness - voice.level) * (1 - Math.exp(-dt * 16))
}
