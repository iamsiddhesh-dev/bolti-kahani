/** When each part of the scene starts, in seconds. */
export const T = {
  rise: 0.5, // she comes up with the gold axe
  ask: 2.7, // "Is this your axe?"
  gold: 5, // the narrator helps
  line: 10, // the line is on screen, and the narrator says it
  speak: 11.2, // the clock waits here for the child's voice
  heard: 12, // and here for the whole line, then he shakes his head
  glad: 13.4, // she is glad that he told the truth
  dive: 14.6,
  end: 16.2,
}

export function beatAt(t: number) {
  if (t < T.ask) return 'rise'
  if (t < T.gold) return 'ask'
  if (t < T.line) return 'gold'
  if (t < T.glad) return 'line'
  return t < T.end ? 'glad' : 'end'
}
