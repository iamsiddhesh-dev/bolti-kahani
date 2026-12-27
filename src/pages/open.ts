import { FIRST } from '../scenes'
import { narrated } from '../scenes/scene'
import { startScene } from '../scenes/clock'
import { bell, soundIsBack, wakeSound } from '../sound'
import { askForMic } from '../speech/listen'
import { finishStory, useProgress } from '../progress'
import { STORY } from '../story'
import { useGame } from '../store'
import { hush, say } from '../voices'
import { FLOWER_OPENED, TOMORROW } from './homeWords'

/** Every page that is not a scene of the story. The village stays behind all of them. */
export type PageName = 'welcome' | 'howto' | 'home' | 'flowers' | 'card' | 'settings'

export function openPage(page: PageName) {
  hush()
  if (useGame.getState().screen !== 'home') startScene('home')
  useGame.setState({ page, blooming: false })
}

/** Call it from a tap: browsers only allow sound and the mic after one. */
export async function startStory() {
  hush()
  const { page } = useGame.getState()
  void wakeSound()
  await askForMic()
  await wakeSound()
  await soundIsBack() // the first voice comes right away
  if (useGame.getState().page !== page) return // they went to another page while the browser asked for the mic
  useProgress.setState({ welcomed: true })
  useGame.setState({ page: 'home', blooming: false })
  startScene(FIRST)
}

/** How long the new flower flies. The same as `land` in pages.css. */
export const LANDS_AFTER_MS = 1900

/** The words stay at least this long, also without sound. */
const READ_MS = 3000
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** The story is over. The first one of a day opens a new flower. */
export async function endStory() {
  const isNew = finishStory(STORY.id)
  openPage('home')
  if (isNew) {
    const isOver = () => !useGame.getState().blooming
    useGame.setState({ blooming: true })
    await wait(LANDS_AFTER_MS)
    if (isOver()) return
    ;[659, 784, 988, 1319].forEach((pitch, i) => bell(pitch, 0.22, i * 0.1))
    await Promise.all([say(narrated(FLOWER_OPENED)), wait(READ_MS)])
    if (isOver()) return
    useGame.setState({ blooming: false })
  }
  void say(narrated(TOMORROW))
}
