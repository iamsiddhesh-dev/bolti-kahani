/** When each part of the scene starts, in seconds. */
export const T = {
  rise: 0.2, // she comes up with his old axe
  ask: 2.1, // "Then is this one yours?"
  old: 4.5, // the narrator helps
  line: 7.9, // the line is on screen, and the narrator says it
  speak: 9.1, // the clock waits here for the child's voice
  heard: 9.9, // and here for the whole line, then he is happy
  gold: 11.1, // the gold axe comes up again: "it was not yours, and you said no"
  silver: 15.7, // and the silver one
  noLie: 20.3, // the gold axe floats to him, and back again. He did not lie to get it
  honest: 26.1, // "You are honest! So I give you all three!"
  wow: 28.5, // he can’t believe it
  give: 29.7, // they fly to him, one after the other
  three: 30.7, // the storyteller says why, while they fly
  happy: 32.8, // he holds them up
  walk: 35.1, // he walks home with them
  stop: 38.3, // he turns round to the child. A long voice ends here, so he never walks on the spot
  bye: 38.8, // the last words of the story
  end: 43.4,
}

/** One axe leaves her this long after the last one, and flies this long. */
export const GAP = 0.7
export const FLIGHT = 1.1

export function beatAt(t: number) {
  if (t < T.ask) return 'rise'
  if (t < T.old) return 'ask'
  if (t < T.line) return 'old'
  if (t < T.gold) return 'line'
  if (t < T.silver) return 'gold'
  if (t < T.noLie) return 'silver'
  if (t < T.honest) return 'noLie'
  if (t < T.three) return 'honest'
  if (t < T.bye) return 'happy'
  return t < T.end ? 'bye' : 'end'
}
