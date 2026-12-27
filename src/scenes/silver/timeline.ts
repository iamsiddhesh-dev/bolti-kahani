/** When each part of the scene starts, in seconds. */
export const T = {
  rise: 0.3, // she comes up with the silver axe
  ask: 2.3, // "And this silver one?"
  line: 4.6, // the line is on screen. The child knows it already
  speak: 5.2, // the clock waits here for the child's voice
  heard: 6, // and here for the whole line, then he shakes his head
  glad: 7.4,
  dive: 8.6,
  end: 10.2,
}

export function beatAt(t: number) {
  if (t < T.ask) return 'rise'
  if (t < T.line) return 'ask'
  if (t < T.glad) return 'line'
  return t < T.end ? 'glad' : 'end'
}
