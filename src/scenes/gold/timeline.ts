/** When each part of the scene starts, in seconds. */
export const T = {
  rise: 0.3, // she comes up with the gold axe
  ask: 2.2, // "Is this your axe?"
  gold: 4.1, // the narrator helps
  line: 9, // the line is on screen, and the narrator says it
  speak: 10.2, // the clock waits here for the child's voice
  heard: 11, // and here for the whole line, then he shakes his head
  glad: 12.3, // she is glad that he told the truth
  dive: 13.4,
  end: 14.9,
}

export function beatAt(t: number) {
  if (t < T.ask) return 'rise'
  if (t < T.gold) return 'ask'
  if (t < T.line) return 'gold'
  if (t < T.glad) return 'line'
  return t < T.end ? 'glad' : 'end'
}
