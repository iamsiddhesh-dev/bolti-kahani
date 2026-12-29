/** When each part of the scene starts, in seconds. */
export const T = {
  see: 2.4, // the boy sees the wolf and jumps
  turn: 4, // he turns to the village
  line: 5, // the line is on screen, and the narrator says it
  speak: 9.4, // the clock waits here for the child's voice
  heard: 10.6, // and here for the whole line, then he shouts it
  follow: 11.4, // we fly with the words
  village: 12.5, // they stop drinking tea and look up
  ask: 13.8, // "Is it a wolf?"
  joke: 15.3, // "It is a joke again."
  back: 17.5, // they turn back to their tea
  quiet: 19.4, // nobody comes
  go: 26.4, // he looks at the wolf, then runs to the village
  end: 29.9,
}

/** When the voice is over, the rest of the shot is left out. See `rests` in scene.ts. */
export const RESTS: [number, number][] = [
  [T.quiet + 4.2, T.go],
]

export function beatAt(t: number) {
  if (t < T.line) return 'start'
  if (t < T.follow) return 'line'
  if (t < T.ask) return 'village'
  if (t < T.joke) return 'ask'
  if (t < T.joke + 3.2) return 'joke'
  if (t < T.quiet) return 'back'
  if (t < T.go) return 'quiet'
  return t < T.end ? 'go' : 'end'
}
