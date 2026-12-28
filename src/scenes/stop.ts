import { STOP_QUESTION } from '../pages/homeWords'
import { openPage } from '../pages/open'
import { rememberPlace } from '../progress'
import { hearAgain, stopCoach } from '../speech/coach'
import { goOnTalking } from '../speech/talk'
import { useGame } from '../store'
import { hush, isTalking, say } from '../voices'
import { storyOf } from '.'
import { clock } from './clock'
import { narrated, type Story } from './scene'

let wasCut = false

/** The child tapped Home in a story. All of it stops, and the storyteller asks if they want to leave. */
export function askToStop() {
  const { screen, stopping, beat, said } = useGame.getState()
  if (stopping || !storyOf(screen) || beat === 'end') return
  wasCut = isTalking()
  stopCoach()
  useGame.setState({ stopping: true, help: false, ...(said ? {} : { mic: 'off', lit: [] }) })
  void say(narrated(STOP_QUESTION))
}

/** What was cut starts again, so nothing is half said. */
export function keepPlaying() {
  const { screen, stopping, beat, said } = useGame.getState()
  const story = storyOf(screen)
  if (!stopping || !story) return
  hush()
  useGame.setState({ stopping: false })
  if (beat === 'line') {
    if (said) return // they are done here, and the story goes on
    if (story.line) void hearAgain(story.line)
    if (story.talk) goOnTalking()
  } else if (wasCut) startPartAgain(story)
}

/** Next time today, the story goes on from the start of this scene. */
export function goHome() {
  if (!useGame.getState().stopping) return
  rememberPlace(useGame.getState().screen)
  openPage('home')
}

const MOMENT = 0.01

function startPartAgain({ beatAt, playSounds }: Story) {
  const beat = beatAt(clock.t)
  let start = clock.t
  while (start > 0 && beatAt(start - MOMENT) === beat) start -= MOMENT
  start = Math.max(start, 0)
  clock.t = start
  playSounds(start - MOMENT, start) // a voice can start together with its part
}
