/** When each part of the scene starts, in seconds. */
export const T = {
  see: 2.4, // the boy sees the wolf and jumps
  turn: 4, // he turns to the village
  line: 5.2, // the line is on screen, and the narrator says it
  speak: 10.4, // the clock waits here for the child's voice
  heard: 11.6, // and here for the whole line, then he shouts it
  follow: 12.4, // we fly with the words
  village: 13.5, // they stop drinking tea and look up
  ask: 15.1, // "Is it a wolf?"
  joke: 16.7, // "It is a joke again."
  back: 18.9, // they turn back to their tea
  quiet: 21.2, // nobody comes
  go: 28.2, // he looks at the wolf, then runs to the village
  end: 32,
}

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
