/** When each part of the scene starts, in seconds. */
export const T = {
  idea: 4, // his face lights up: "I will play a trick!"
  line: 7.2, // the line is on screen, and the narrator says it
  ready: 7.9, // he stands up
  speak: 12.8, // the clock waits here for the child's voice
  heard: 14, // and here for the whole line, then he shouts it
  follow: 14.8, // we fly with the words
  village: 15.9, // the village hears
  run: 17.9,
  climb: 20.5,
  arrive: 23,
  laugh: 25.8,
  wolf: 28, // the real wolf looks out of the wood
  end: 32.6,
}

export function beatAt(t: number) {
  if (t < T.idea) return 'intro'
  if (t < T.line) return 'idea'
  if (t < T.follow) return 'line'
  if (t >= T.run && t < T.climb) return 'coming'
  if (t < T.wolf) return 'action'
  return t < T.end ? 'wolf' : 'end'
}
