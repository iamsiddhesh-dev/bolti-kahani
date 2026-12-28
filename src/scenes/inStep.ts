import { voicePlaying } from '../sound'

/**
 * For moves that show what the storyteller says. The same words take 5 seconds in one language and 8 in another, so the moves
 * are written for a voice that begins at `at` and is `usual` seconds long, and they get slower or faster with the real one.
 * Gives the time inside that usual voice.
 */
export function inStep(at: number, usual: number) {
  let slower = 1
  return (t: number) => {
    const now = voicePlaying()
    if (t < at) slower = 1
    // Only the voice that began here counts, not the last one or the next one.
    else if (now && Math.abs(now.seconds - (t - at)) < 0.5) slower = now.length / usual
    return (t - at) / (t < at ? 1 : slower)
  }
}
