/** When each part of the scene starts, in seconds. */
export const T = {
  rise: 0.3, // she comes up with his old axe
  ask: 2.3, // "Then is this one yours?"
  old: 4.6, // the narrator helps
  line: 8.2, // the line is on screen, and the narrator says it
  speak: 9.4, // the clock waits here for the child's voice
  heard: 10.2, // and here for the whole line, then he is happy
  gold: 11.6, // the gold axe comes up again: "it was not yours, and you said no"
  silver: 16.3, // and the silver one
  noLie: 21, // the gold axe floats to him, and back again. He did not lie to get it
  honest: 26.8, // "You are honest! So I give you all three!"
  wow: 29.2, // he can’t believe it
  give: 30.7, // they fly to him, one after the other
  happy: 34.3, // he holds them up
  walk: 37.6, // he walks home with them
  stop: 40.8, // he turns round to the child. A long voice ends here, so he never walks on the spot
  bye: 41.8, // the last words of the story
  end: 46.8,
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
  if (t < T.happy) return 'honest'
  if (t < T.bye) return 'happy'
  return t < T.end ? 'bye' : 'end'
}
