/** When each part of the scene starts, in seconds. */
export const T = {
  line: 4.5, // the line is on screen, and the narrator says it
  speak: 9.1, // the clock waits here for the child's voice
  heard: 10.3, // and here for the whole line, then he shouts it
  words: 10.8, // we look over his shoulder at the wolf
  hit: 11.3, // the words reach the wolf, and he jumps
  run: 11.9,
  trip: 13.1, // he falls over his own feet
  up: 14.7,
  gone: 16, // "The wolf is gone!"
  well: 19, // "Well done!"
  tea: 21.3, // "Can I drink my tea now?"
  safe: 23.3, // the sheep eat grass again
  bye: 27.9, // everyone waves
  end: 32.5,
}

export function beatAt(t: number) {
  if (t < T.line) return 'start'
  if (t < T.hit) return 'line'
  if (t < T.gone) return 'run'
  if (t < T.well) return 'gone'
  if (t < T.tea) return 'well'
  if (t < T.safe) return 'tea'
  if (t < T.bye) return 'safe'
  return t < T.end ? 'bye' : 'end'
}
