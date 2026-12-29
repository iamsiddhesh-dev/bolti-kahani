/** When each part of the scene starts, in seconds. */
export const T = {
  you: 5.5, // "Today, you are the woodcutter!"
  slip: 8.1, // the axe slips out of his hand
  splash: 8.95,
  fell: 9.4, // "Oh no!"
  deep: 12.6, // the storyteller tells the child what to do
  line: 17.6, // the line is on screen, and the narrator says it
  speak: 19, // the clock waits here for the child's voice
  heard: 20.1, // and here for the whole line, then he calls it
  shine: 21.3, // the water starts to shine
  rise: 22.2, // and she comes up
  fairy: 23.9, // "A water fairy!"
  end: 27.7,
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
