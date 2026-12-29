/** When each part of the scene starts, in seconds. */
export const T = {
  tree: 1.8, // first one looks under a sheep, then one looks behind the tree
  ask: 3.4, // "Where is the wolf?"
  stare: 4.7, // they all turn to the boy
  truth: 5.7, // he stops laughing, and the narrator helps
  line: 8.6, // the line is on screen, and the narrator says it
  speak: 12.9, // the clock waits here for the child's voice
  heard: 14, // and here for the whole line, then he says it
  gasp: 15.2,
  ran: 16.4, // "I ran all the way!"
  tea: 21, // "My tea is cold!"
  leave: 23.4, // they walk home
  alone: 27.8,
  rustle: 28.9, // something moves behind him
  end: 31.4,
}

/** When the voice is over, the rest of the shot is left out. See `rests` in scene.ts. */
export const RESTS: [number, number][] = [
  [T.leave + 2.6, T.alone],
]

export function beatAt(t: number) {
  if (t < T.ask) return 'search'
  if (t < T.truth) return 'ask'
  if (t < T.line) return 'truth'
  if (t < T.gasp) return 'line'
  if (t < T.ran) return 'gasp'
  if (t < T.tea) return 'ran'
  if (t < T.leave) return 'tea'
  if (t < T.alone) return 'leave'
  return t < T.end ? 'alone' : 'end'
}
