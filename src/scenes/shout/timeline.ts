import { endTurn, skipTurn } from '../../speech/turn'
import { useGame, type Beat, type Mic } from '../../store'

export const LINE = 'Wolf! Wolf!'

/** When each part of the scene starts, in seconds. */
export const T = {
  ready: 4.4, // he stands up, and the mic gets ready
  speak: 6.2, // the clock waits here for the child's voice
  heard: 7.4, // and here for the whole line, then he shouts it
  follow: 8.2, // we fly with the words
  village: 9.3, // the village hears
  run: 11.3,
  climb: 13.9,
  arrive: 16.4,
  laugh: 19.2,
  wolf: 21.4, // the real wolf looks out of the wood
  end: 26,
}

/** Every move in the scene comes from this one clock, so nothing can drift apart. */
export const clock = { t: 0 }

const JUST_BEFORE_SHOUT = T.heard - 0.01
const CATCH_UP = 4
const LET_GO = 2

/**
 * Only the child's voice gets the clock from `speak` to `heard`. The boy breathes in as soon as
 * a voice starts, holds it until the line is heard, and lets go if they stop.
 */
function nextTime(t: number, dt: number, mic: Mic, said: boolean) {
  if (t >= T.heard) return Math.min(t + dt, T.end)
  if (said) return t + dt * CATCH_UP
  if (mic === 'hearing') return Math.min(t + dt, JUST_BEFORE_SHOUT)
  if (t < T.speak) return Math.min(t + dt, T.speak)
  return Math.max(t - dt * LET_GO, T.speak)
}

function beatAt(t: number): Beat {
  if (t < T.ready) return 'intro'
  if (t < T.follow) return 'line'
  if (t < T.wolf) return 'action'
  return t < T.end ? 'wolf' : 'end'
}

export function advanceClock(dt: number) {
  const game = useGame.getState()
  clock.t = nextTime(clock.t, dt, game.mic, game.said)
  const beat = beatAt(clock.t)
  if (beat !== game.beat) useGame.setState({ beat })
}

export function startShout() {
  endTurn()
  clock.t = 0
  useGame.setState({ screen: 'shout', beat: 'intro', mic: 'off', lit: [], said: false, help: false })
}

export function skipLine() {
  if (clock.t >= T.heard) return
  clock.t = T.heard
  skipTurn(LINE)
}
