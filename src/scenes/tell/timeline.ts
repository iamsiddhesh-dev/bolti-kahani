/** When each part of the scene starts, in seconds. */
export const T = {
  hello: 0.5, // "What happened?"
  tell: 4.6, // the narrator tells the child what to do
  line: 9.4, // the talk starts
  speak: 9.5, // the clock waits here until the child has told her everything
  heard: 9.6,
  look: 9.9, // "I will look for it!"
  dive: 13.4,
  end: 15.4,
}

export function beatAt(t: number) {
  if (t < T.tell) return 'hello'
  if (t < T.line) return 'tell'
  if (t < T.heard) return 'line'
  if (t < T.dive) return 'look'
  return t < T.end ? 'dive' : 'end'
}
