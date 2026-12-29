/** When each part of the scene starts, in seconds. */
export const T = {
  hello: 0.4, // "What happened?"
  tell: 4.1, // the narrator tells the child what to do
  line: 8, // the talk starts
  speak: 8.1, // the clock waits here until the child has told her everything
  heard: 8.2,
  look: 8.5, // "I will look for it!"
  dive: 12.1,
  end: 13.9,
}

export function beatAt(t: number) {
  if (t < T.tell) return 'hello'
  if (t < T.line) return 'tell'
  if (t < T.heard) return 'line'
  if (t < T.dive) return 'look'
  return t < T.end ? 'dive' : 'end'
}
