/** When each part of the scene starts, in seconds. */
export const T = {
  line: 4.5, // the line is on screen, and the narrator says it
  speak: 9.7, // the clock waits here for the child's voice
  heard: 10.9, // and here for the whole line, then he shouts it
  words: 11.4, // we look over his shoulder at the wolf
  hit: 11.9, // the words reach the wolf, and he jumps
  run: 12.5,
  trip: 13.7, // he falls over his own feet
  up: 15.4,
  gone: 16.7, // "The wolf is gone!"
  well: 19.9, // "Well done!"
  tea: 22.7, // "Can I drink my tea now?"
  safe: 24.9, // the sheep eat grass again
  bye: 30.3, // everyone waves
  end: 35.9,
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
