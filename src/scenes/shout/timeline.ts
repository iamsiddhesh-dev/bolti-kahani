/** When each part of the scene starts, in seconds. */
export const T = {
  line: 3.7, // the line is on screen, and the narrator says it
  ready: 4.4, // he stands up
  speak: 9.3, // the clock waits here for the child's voice
  heard: 10.5, // and here for the whole line, then he shouts it
  follow: 11.3, // we fly with the words
  village: 12.4, // the village hears
  run: 14.4,
  climb: 17,
  arrive: 19.5,
  laugh: 22.3,
  wolf: 24.5, // the real wolf looks out of the wood
  end: 29.1,
}

export function beatAt(t: number) {
  if (t < T.line) return 'intro'
  if (t < T.follow) return 'line'
  if (t >= T.run && t < T.climb) return 'coming'
  if (t < T.wolf) return 'action'
  return t < T.end ? 'wolf' : 'end'
}
