import { useProgress } from '../progress'
import { askToStop, keepPlaying } from '../scenes/stop'
import { useGame } from '../store'
import { openPage } from './open'

/** Before a language is picked there is no page to go back to. */
const isHome = () => {
  const { screen, page } = useGame.getState()
  return screen === 'home' && (page === 'home' || !useProgress.getState().welcomed)
}

/** The back button of a phone goes to the first screen, not out of the game. In a story it asks first, and then it takes the question away. */
export function watchBackButton() {
  useGame.subscribe(() => {
    if (!isHome() && !history.state?.away) history.pushState({ away: true }, '')
  })
  addEventListener('popstate', () => {
    const { screen, stopping } = useGame.getState()
    if (stopping) keepPlaying()
    else if (screen !== 'home') askToStop()
    else if (!isHome()) openPage('home')
  })
}
