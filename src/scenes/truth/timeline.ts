/** When each part of the scene starts, in seconds. */
export const T = {
  tree: 2, // first one looks under a sheep, then one looks behind the tree
  ask: 3.9, // "Where is the wolf?"
  stare: 5.6, // they all turn to the boy
  truth: 6.9, // he stops laughing, and the narrator helps
  line: 10.2, // the line is on screen, and the narrator says it
  speak: 15, // the clock waits here for the child's voice
  heard: 16.1, // and here for the whole line, then he says it
  gasp: 17.5,
  ran: 18.9, // "I ran all the way!"
  tea: 23, // "My tea is cold!"
  leave: 25.6, // they walk home
  alone: 30,
  rustle: 31.4, // something moves behind him
  end: 34,
}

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
