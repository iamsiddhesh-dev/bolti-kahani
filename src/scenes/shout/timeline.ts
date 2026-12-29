/** When each part of the scene starts, in seconds. */
export const T = {
  idea: 3.4, // his face lights up: "I will play a trick!"
  line: 6.4, // the line is on screen, and the narrator says it
  ready: 7.1, // he stands up
  speak: 10.8, // the clock waits here for the child's voice
  heard: 12, // and here for the whole line, then he shouts it
  follow: 12.8, // we fly with the words
  village: 13.9, // the village hears
  run: 15.8,
  climb: 18.3,
  arrive: 20.8,
  laugh: 23.5,
  wolf: 25.6, // the real wolf looks out of the wood
  end: 30.2,
}

/** When the voice is over, the rest of the shot is left out. See `rests` in scene.ts. */
export const RESTS: [number, number][] = [
  [T.wolf + 2.9, T.end],
]

export function beatAt(t: number) {
  if (t < T.idea) return 'intro'
  if (t < T.line) return 'idea'
  if (t < T.follow) return 'line'
  if (t >= T.run && t < T.climb) return 'coming'
  if (t < T.wolf) return 'action'
  return t < T.end ? 'wolf' : 'end'
}
