import { useGame } from '../store'
import { openPage } from './open'

const isHome = () => {
  const { screen, page } = useGame.getState()
  return screen === 'home' && (page === 'home' || page === 'welcome')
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
