import { skipTurn } from '../speech/turn'
import { voicePlaying } from '../sound'
import { stopCoach } from '../speech/coach'
import { NO_TALK, useGame, type Mic } from '../store'
import { isTalking } from '../voices'
import { sceneAfter, storyOf, storyWith, type Screen } from '.'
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
  if (said) return Math.min(t + dt * CATCH_UP, heard) // a big step would start the next voice while the turn ends, and nobody would hear it
  if (mic === 'hearing') return Math.min(t + dt, heard - 0.01)
  if (t < speak) return Math.min(t + dt, speak)
  return Math.max(t - dt * LET_GO, speak)
}

/** The voice the picture follows, and where the clock stood when it started. */
let led: { voice?: object; from: number } = { from: NaN }
/** What is said now has nothing to do with the picture: a new scene or part, the child's turn, a question over the story. */
const letGoOfVoice = () => {
  led = { voice: voicePlaying()?.voice, from: NaN }
}
const MOST_APART = 0.1
const FAR_APART = 0.4
const WAIT = 0.5

/**
 * On a busy computer the picture can freeze while the voice goes on. Then hands and lips would come too late until the end of
 * the scene. So the clock runs faster until it is where the voice is. When the loudspeaker starts slowly, the voice is the late
 * one: the clock goes at half speed, or stands if that is not enough. In the child's turn it only follows the child.
 */
export function withVoice(t: number, before: number, dt: number, { speak, heard, end }: Story['times']) {
  const now = voicePlaying()
  const isTurn = before >= speak && before < heard
  if (isTurn) letGoOfVoice()
  else if (now?.voice !== led.voice) led = { voice: now?.voice, from: before }
  if (!now || isTurn) return t
  const goal = Math.min(led.from + now.seconds, before < speak ? speak : end)
  if (goal - t > MOST_APART) return Math.min(t + dt * CATCH_UP, goal)
  if (t - goal > MOST_APART && !now.isOver) return t - goal > FAR_APART ? before : Math.min(t, Math.max(goal, before + dt * WAIT))
  return t
}

/** The pause between two voices, in seconds. */
const BREATH = 0.3
/** How long nobody has talked. */
let quiet = 0

/** The voice of this part was heard to its end. A voice that never came doesn't count, so there is time to read its words. */
function isPartTold() {
  const now = voicePlaying()
  return Boolean(now?.isOver && now.voice === led.voice && !Number.isNaN(led.from))
}

/** Where the clock can go on when all is said and nothing new would be seen. */
function afterRest({ rests = [] }: Story, t: number) {
  const rest = rests.find(([from, to]) => t >= from && t < to)
  return rest && quiet >= BREATH && isPartTold() ? rest[1] : t
}
const JUST_BEFORE = 0.001

/** Moves the clock and plays what happens on the way. A finished scene leads into the next one. */
export function advanceClock(story: Story, dt: number) {
  const { mic, said, beat: lastBeat, screen, stopping } = useGame.getState()
  if (stopping) return letGoOfVoice()
  const before = clock.t
  clock.t = withVoice(nextTime(before, dt, story.times, mic, said), before, dt, story.times)
  quiet = isTalking() ? 0 : quiet + dt
  // Some voices are longer than the time they have. The next part waits for them, and for a short breath.
  if (lastBeat !== 'line' && quiet < BREATH && story.beatAt(clock.t) !== story.beatAt(before)) clock.t = before
  if (clock.t > before) story.playSounds(before, clock.t)
  const rested = afterRest(story, clock.t)
  if (rested > clock.t) {
    clock.t = rested
    story.playSounds(rested - JUST_BEFORE, rested)
  }

  const next = sceneAfter(screen)
  if (clock.t >= story.times.end && next) return startScene(next)
  const beat = story.beatAt(clock.t)
  if (beat === lastBeat) return
  letGoOfVoice()
  useGame.setState({ beat })
}

export function startScene(screen: Screen) {
  stopCoach()
  letGoOfVoice()
  clock.t = 0
  const beat = storyOf(screen)?.beatAt(0) ?? 'intro'
  // The phone numbers stay until the story is over, so a grown-up has time to see them.
  const { screen: last, talk } = useGame.getState()
  const helpline = talk.helpline && storyWith(last) === storyWith(screen)
  useGame.setState({ screen, beat, mic: 'off', lit: [], said: false, talk: { ...NO_TALK, helpline }, help: false, stopping: false })
}

/** For a child whose mic doesn't work. */
export function skipLine({ times, line }: Story) {
  if (clock.t >= times.heard) return
  stopCoach()
  clock.t = times.heard
  skipTurn(line?.en ?? '')
}
