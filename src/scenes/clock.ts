import { skipTurn } from '../speech/turn'
import { stopCoach } from '../speech/coach'
import { NO_TALK, useGame, type Mic } from '../store'
import { sceneAfter, storyOf, type Screen } from '.'
import type { Story } from './scene'

/** Every move in a scene comes from this one clock, so nothing can drift apart. */
export const clock = { t: 0 }

const CATCH_UP = 4
const LET_GO = 2

/**
 * Only the child's voice gets the clock from `speak` to `heard`. The boy breathes in as soon as
 * a voice starts, holds it until the line is heard, and lets go if they stop.
 */
export function nextTime(t: number, dt: number, { speak, heard, end }: Story['times'], mic: Mic, said: boolean) {
  if (t >= heard) return Math.min(t + dt, end)
  if (said) return t + dt * CATCH_UP
  if (mic === 'hearing') return Math.min(t + dt, heard - 0.01)
  if (t < speak) return Math.min(t + dt, speak)
  return Math.max(t - dt * LET_GO, speak)
}

/** Moves the clock and plays what happens on the way. A finished scene leads into the next one. */
export function advanceClock(story: Story, dt: number) {
  const { mic, said, beat: lastBeat, screen } = useGame.getState()
  const before = clock.t
  clock.t = nextTime(before, dt, story.times, mic, said)
  if (clock.t > before) story.playSounds(before, clock.t)

  const next = sceneAfter(screen)
  if (clock.t >= story.times.end && next) return startScene(next)
  const beat = story.beatAt(clock.t)
  if (beat !== lastBeat) useGame.setState({ beat })
}

export function startScene(screen: Screen) {
  stopCoach()
  clock.t = 0
  const beat = storyOf(screen)?.beatAt(0) ?? 'intro'
  useGame.setState({ screen, beat, mic: 'off', lit: [], said: false, talk: NO_TALK, help: false })
}

/** For a child whose mic doesn't work. */
export function skipLine({ times, line }: Story) {
  if (clock.t >= times.heard) return
  stopCoach()
  clock.t = times.heard
  skipTurn(line?.en ?? '')
}
