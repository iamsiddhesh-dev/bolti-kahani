import { useProgress } from '../progress'
import { useGame } from '../store'
import { openPage } from './open'

/** Before a language is picked there is no page to go back to. */
const isHome = () => {
  const { screen, page } = useGame.getState()
  return screen === 'home' && (page === 'home' || !useProgress.getState().welcomed)
}

/** The back button of a phone goes to the first screen, not out of the game. */
export function watchBackButton() {
  useGame.subscribe(() => {
    if (!isHome() && !history.state?.away) history.pushState({ away: true }, '')
  })
  addEventListener('popstate', () => {
    if (!isHome()) openPage('home')
  })
}
