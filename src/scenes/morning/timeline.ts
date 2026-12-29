/** When each part of the scene starts, in seconds. Every part before the line is said in two languages. */
export const T = {
  village: 0.4,
  everyDay: 10.4, // up the hill
  you: 17.7, // he turns to the child and waves. Behind him the sheep walk off
  far: 29.3, // he sees how far they went
  line: 36.7, // the line is on screen, and the narrator says it
  speak: 40.4, // the clock waits here for the child's voice
  heard: 41.6, // and here for the whole line, then he shouts it
  follow: 42.4, // we fly with the words
  after: 43.7, // the sheep trot home
  nap: 45.6, // all but one
  wake: 47.2,
  home: 47.7, // it runs to him
  day: 50, // "All day, only sheep." It is with him
  alone: 51.6, // he sits down
  yawn: 54,
  end: 56.3,
}

/** When the voice is over, the rest of the shot is left out. See `rests` in scene.ts. */
export const RESTS: [number, number][] = [
  [T.village + 3.6, T.everyDay],
  [T.everyDay + 2.5, T.you],
  [T.you + 4.5, T.far],
  [T.far + 2.5, T.line],
]

export function beatAt(t: number) {
  if (t < T.everyDay) return 'village'
  if (t < T.you) return 'everyDay'
  if (t < T.far) return 'you'
  if (t < T.line) return 'far'
  if (t < T.after) return 'line'
  if (t < T.day) return 'after'
  return t < T.end ? 'alone' : 'end'
}
