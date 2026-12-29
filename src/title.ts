import type { PageName } from './pages/names'
import { storyWith, type Screen } from './scenes'
import { useGame } from './store'
import { STORIES } from './story'

const GAME = 'Talking Tales'
const PAGE_TITLES: Record<PageName, string> = {
  open: `${GAME}: speak English inside a story`, // the same as in index.html
  home: GAME,
  language: `Pick your language · ${GAME}`,
  practice: `Practice · ${GAME}`,
  stories: `Stories · ${GAME}`,
  howto: `How to play · ${GAME}`,
  flowers: `My flowers · ${GAME}`,
  card: `My card · ${GAME}`,
  settings: `Settings · ${GAME}`,
  mic: `Turn on the mic · ${GAME}`,
}

/** The name of the page comes first, because a browser tab cuts off the end. */
export function titleOf({ screen, page }: { screen: Screen; page: PageName }) {
  const story = storyWith(screen)
  return story ? `${STORIES[story].en} · ${GAME}` : PAGE_TITLES[page]
}

export function nameTheTab() {
  const update = () => {
    const title = titleOf(useGame.getState())
    if (document.title !== title) document.title = title
  }
  update()
  useGame.subscribe(update)
}
