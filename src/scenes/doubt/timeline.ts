/** When each part of the scene starts, in seconds. */
export const T = {
  stop: 3.9, // until here he runs. Then he stands in front of Dada ji, out of breath
  again: 5.1, // "You again?"
  tell: 8.4, // the narrator tells the child what to do
  line: 13.9, // the talk starts
  speak: 14, // the clock waits here until Dada ji believes him
  heard: 14.1,
  believe: 14.4, // "I believe you!"
  go: 17.3, // "Everyone, come to the hill!"
  run: 19.4,
  done: 21.1, // "You did it!"
  end: 25,
}

export function beatAt(t: number) {
  if (t < T.again) return 'start'
  if (t < T.tell) return 'again'
  if (t < T.line) return 'tell'
  if (t < T.heard) return 'line'
  if (t < T.go) return 'believe'
  if (t < T.done) return 'go'
  return t < T.end ? 'done' : 'end'
}
