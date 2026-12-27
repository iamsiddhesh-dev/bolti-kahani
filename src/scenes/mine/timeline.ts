/** When each part of the scene starts, in seconds. */
export const T = {
  rise: 0.3, // she comes up with his old axe
  ask: 2.3, // "Then is this one yours?"
  old: 4.6, // the narrator helps
  line: 8.2, // the line is on screen, and the narrator says it
  speak: 9.4, // the clock waits here for the child's voice
  heard: 10.2, // and here for the whole line, then he is happy
  all: 11.6, // the gold and the silver axe come up too
  truth: 13, // "Take all three!"
  home: 16.8, // he walks home with them
  bye: 21.2, // she waves
  end: 26.5,
}

export function beatAt(t: number) {
  if (t < T.ask) return 'rise'
  if (t < T.old) return 'ask'
  if (t < T.line) return 'old'
  if (t < T.all) return 'line'
  if (t < T.truth) return 'all'
  if (t < T.home) return 'truth'
  if (t < T.bye) return 'home'
  return t < T.end ? 'bye' : 'end'
}
