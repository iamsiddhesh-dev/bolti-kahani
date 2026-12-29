/** When each part of the scene starts, in seconds. */
export const T = {
  rise: 0.2, // she comes up with the silver axe
  ask: 2.1, // "And this silver one?"
  line: 4.3, // the line is on screen. The child knows it already
  speak: 4.9, // the clock waits here for the child's voice
  heard: 5.7, // and here for the whole line, then he shakes his head
  glad: 7,
  dive: 8.1,
  end: 9.6,
}

export function beatAt(t: number) {
  if (t < T.ask) return 'rise'
  if (t < T.line) return 'ask'
  if (t < T.glad) return 'line'
  return t < T.end ? 'glad' : 'end'
}
