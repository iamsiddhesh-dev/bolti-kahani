/** When each part of the scene starts, in seconds. */
export const T = {
  stop: 3.9, // until here he runs. Then he stands in front of Dada ji, out of breath
  again: 4.8, // "You again?"
  tell: 7.8, // the narrator tells the child what to do
  line: 13.3, // the talk starts
  speak: 13.4, // the clock waits here until Dada ji believes him
  heard: 13.5,
  believe: 13.8, // "I believe you!"
  go: 15.9, // "Everyone, come to the hill!"
  run: 18,
  done: 19.1, // "You did it!"
  end: 23,
}

/** When the voice is over, the rest of the shot is left out. See `rests` in scene.ts. */
export const RESTS: [number, number][] = [
  [T.done + 2, T.end],
]

export function beatAt(t: number) {
  if (t < T.again) return 'start'
  if (t < T.tell) return 'again'
  if (t < T.line) return 'tell'
  if (t < T.heard) return 'line'
  if (t < T.go) return 'believe'
  if (t < T.done) return 'go'
  return t < T.end ? 'done' : 'end'
}
