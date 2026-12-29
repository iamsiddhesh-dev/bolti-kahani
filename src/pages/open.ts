import type { Language } from '../languages'
import { finishPractice, finishStory, forgetPlace, useProgress } from '../progress'
import { storyWith } from '../scenes'
import { startScene } from '../scenes/clock'
import { narrated } from '../scenes/scene'
import { bell, soundIsBack, wakeSound } from '../sound'
import { askForMic, micWillAsk } from '../speech/listen'
import { useGame } from '../store'
import { sceneToPlay, type StoryId } from '../story'
import { dipKite, FLOWER_LANDS_MS, flyKite } from '../ui/air/engine'
import { hush, say } from '../voices'
import { FLOWER_OPENED, MIC_QUESTION, NEXT_STORY } from './homeWords'
import type { PageName } from './names'
import { hello } from './welcomeWords'

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const chime = (...pitches: number[]) => pitches.forEach((pitch, i) => bell(pitch, 0.16, i * 0.09))

/** Counts the pages, so something that had to wait can tell that the child is somewhere else by now. */
let visit = 0

export function openPage(page: PageName) {
  hush()
  visit++
  if (useGame.getState().screen !== 'home') startScene('home')
  useGame.setState({ page, ...NOTHING_HAPPENS })
}
const NOTHING_HAPPENS = { blooming: false, goodbye: false, asking: false, starting: false, leaving: false, flying: false }

/** The child picked a story on the page with all of them. Its kite comes to the front. */
export function showStory(picked: StoryId) {
  useProgress.setState({ picked })
  openPage('home')
}

// These times are in the css too: `lift` in open.css and `lift-off` in language.css.
const KITE_LIFTS_MS = 750
const KITE_PICKED_MS = 900

/** The very first tap. It only wakes the sound. The mic comes later, when the child knows what it is for. */
export async function openGame() {
  void wakeSound().then(() => chime(523, 659, 784, 1047))
  await wait(KITE_LIFTS_MS)
  openPage('language')
}

/** The others fly off, and the picked kite grows and follows them. The hello goes on over the next page. */
export async function pickLanguage(language: Language) {
  hush()
  const mine = visit
  useProgress.setState({ language })
  await wakeSound()
  chime(659, 988)
  void say(narrated(hello))
  await wait(KITE_PICKED_MS)
  if (mine !== visit) return // they went back
  useProgress.setState({ welcomed: true })
  useGame.setState({ page: 'home' })
}

/** The story starts anyway if nobody answers the browser's question. It asks again when it is time to speak. */
const MIC_ANSWER_MS = 8_000

/** The words stay at least this long, also without sound. */
const READ_MS = 3000

/** The kite was let go. Call it from a tap: browsers only allow sound and the mic after one. */
export async function play() {
  if (useGame.getState().starting) return
  hush()
  const mine = visit
  useGame.setState({ starting: true, goodbye: false })
  dipKite()
  void wakeSound()
  if (await micWillAsk()) {
    if (mine !== visit) return
    useGame.setState({ asking: true })
    await Promise.all([say(narrated(MIC_QUESTION)), wait(READ_MS)])
    if (mine !== visit) return
  }
  const canHear = await Promise.race([askForMic(), wait(MIC_ANSWER_MS).then(() => true)])
  if (mine !== visit) return // they went to another page while the browser asked
  if (canHear) await startStory()
  else openPage('mic')
}

/** The small button next to it. They left the story in the middle, and want all of it. */
export function startAgain() {
  forgetPlace()
  return play()
}

export async function startStory() {
  hush()
  const mine = visit
  await wakeSound()
  if (useGame.getState().page === 'home') {
    const flight = flyKite()
    useGame.setState({ asking: false, leaving: true, flying: !!flight })
    chime(523, 784, 1047)
    await flight
  }
  await soundIsBack() // usually over by now. The first voice comes right away
  if (mine !== visit) return
  const { flying } = useGame.getState()
  useGame.setState({ page: 'home', ...NOTHING_HAPPENS, flying })
  startScene(sceneToPlay())
}

/** The story is over. The first one of a day opens a new flower. */
export async function endStory() {
  const story = storyWith(useGame.getState().screen)
  if (!story) return
  const { left } = useProgress.getState()
  const isNew = finishStory(story)
  // They may have left the other story in the middle.
  if (left && storyWith(left.screen) !== story) useProgress.setState({ left })
  // Its own kite brings the flower. Then the next one comes to the front.
  useProgress.setState({ picked: story })
  await comeHome(isNew)
  if (useProgress.getState().picked === story) useProgress.setState({ picked: undefined })
}

/** The practice is over. It opens the flower of the day too, if the child has spoken. */
export const endPractice = (hasSpoken: boolean) => (hasSpoken ? comeHome(finishPractice()) : openPage('home'))

/** Home, with a new flower or without one. It always invites them to the next story. */
async function comeHome(isNew: boolean) {
  openPage('home')
  const mine = visit
  if (isNew) {
    const isOver = () => !useGame.getState().blooming
    useGame.setState({ blooming: true })
    await wait(FLOWER_LANDS_MS)
    if (isOver()) return
    chime(659, 784, 988, 1319)
    await Promise.all([say(narrated(FLOWER_OPENED)), wait(READ_MS)])
    if (isOver()) return
    useGame.setState({ blooming: false })
  }
  useGame.setState({ goodbye: true })
  await Promise.all([say(narrated(NEXT_STORY)), wait(READ_MS)])
  if (mine === visit) useGame.setState({ goodbye: false })
}
