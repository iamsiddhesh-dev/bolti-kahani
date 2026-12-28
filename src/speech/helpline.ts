import { askToStop } from '../scenes/stop'
import { useGame } from '../store'
import { hush } from '../voices'

const show = (helping: boolean) => useGame.setState(({ talk }) => ({ talk: { ...talk, helping } }))

/** The story stands still, and the page with the phone numbers opens. */
export function openHelpline() {
  askToStop()
  hush() // here nobody asks if they want to stop
  if (useGame.getState().stopping) show(true)
}

export const closeHelpline = () => show(false)
