/** When each part of the scene starts, in seconds. */
export const T = {
  you: 5.6, // "Today, you are the woodcutter!"
  slip: 8.3, // the axe slips out of his hand
  splash: 9.15,
  fell: 9.8, // "Oh no!"
  deep: 13, // the storyteller tells the child what to do
  line: 18.2, // the line is on screen, and the narrator says it
  speak: 19.6, // the clock waits here for the child's voice
  heard: 20.7, // and here for the whole line, then he calls it
  shine: 22, // the water starts to shine
  rise: 23, // and she comes up
  fairy: 24.9, // "A water fairy!"
  end: 28.6,
}

export function beatAt(t: number) {
  if (t < T.you) return 'start'
  if (t < T.slip) return 'you'
  if (t < T.fell) return 'slip'
  if (t < T.deep) return 'fell'
  if (t < T.line) return 'deep'
  if (t < T.shine) return 'line'
  if (t < T.fairy) return 'rise'
  return t < T.end ? 'fairy' : 'end'
}
