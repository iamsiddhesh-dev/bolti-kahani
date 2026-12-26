/** When each part of the scene starts, in seconds. Every part before the line is said in two languages. */
export const T = {
  village: 0.6,
  everyDay: 10.4, // up the hill
  you: 17.7, // he turns to the child and waves. Behind him the sheep walk off
  far: 29.3, // he sees how far they went
  line: 36.7, // the line is on screen, and the narrator says it
  speak: 40.4, // the clock waits here for the child's voice
  heard: 41.6, // and here for the whole line, then he shouts it
  follow: 42.4, // we fly with the words
  after: 44, // the sheep trot home
  nap: 45.9, // all but one
  wake: 48.6,
  home: 49.1, // it runs to him
  alone: 53.4, // he sits down
  yawn: 58.1,
  end: 62.7,
}

export function beatAt(t: number) {
  if (t < T.everyDay) return 'village'
  if (t < T.you) return 'everyDay'
  if (t < T.far) return 'you'
  if (t < T.line) return 'far'
  if (t < T.after) return 'line'
  if (t < T.alone) return 'after'
  return t < T.end ? 'alone' : 'end'
}
