/** When each part of the scene starts, in seconds. */
export const T = {
  tree: 2, // first one looks under a sheep, then one looks behind the tree
  ask: 3.9, // "Where is the wolf?"
  stare: 5.2, // they all turn to the boy
  truth: 6.1, // he stops laughing, and the narrator helps
  line: 9.4, // the line is on screen, and the narrator says it
  speak: 14.2, // the clock waits here for the child's voice
  heard: 15.3, // and here for the whole line, then he says it
  gasp: 16.7,
  ran: 18.1, // "I ran all the way!"
  tea: 22.5, // "My tea is cold!"
  leave: 25.1, // they walk home
  alone: 29.5,
  rustle: 30.9, // something moves behind him
  end: 33.5,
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
