/** When each part of the scene starts, in seconds. */
export const T = {
  hill: 5, // until here he runs to the village. Then everyone is on the hill
  line: 9.5, // the line is on screen, and the narrator says it
  speak: 14.7, // the clock waits here for the child's voice
  heard: 15.9, // and here for the whole line, then he shouts it
  words: 16.4, // we look over his shoulder at the wolf
  hit: 16.9, // the words reach the wolf, and he jumps
  run: 17.5,
  trip: 18.7, // he falls over his own feet
  up: 20.4,
  gone: 21.7, // "The wolf is gone!"
  well: 24.9, // "Well done!"
  tea: 27.7, // "Can I drink my tea now?"
  safe: 29.9, // the sheep eat grass again
  bye: 35.3, // everyone waves
  end: 40.9,
}

export function beatAt(t: number) {
  if (t < T.hill) return 'bridge'
  if (t < T.line) return 'start'
  if (t < T.hit) return 'line'
  if (t < T.gone) return 'run'
  if (t < T.well) return 'gone'
  if (t < T.tea) return 'well'
  if (t < T.safe) return 'tea'
  if (t < T.bye) return 'safe'
  return t < T.end ? 'bye' : 'end'
}
