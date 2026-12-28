import type { ComponentType } from 'react'
import { useGame } from '../store'
import { CardPage } from './CardPage'
import { FlowersPage } from './FlowersPage'
import { HomePage } from './HomePage'
import { HowtoPage } from './HowtoPage'
import { LanguagePage } from './LanguagePage'
import { MicPage } from './MicPage'
import type { PageName } from './names'
import { OpenPage } from './OpenPage'
import { PracticePage } from './PracticePage'
import { SettingsPage } from './SettingsPage'
import { StoriesPage } from './StoriesPage'

const PAGES: Record<PageName, ComponentType> = {
  open: OpenPage,
  language: LanguagePage,
  home: HomePage,
  practice: PracticePage,
  stories: StoriesPage,
  howto: HowtoPage,
  flowers: FlowersPage,
  card: CardPage,
  settings: SettingsPage,
  mic: MicPage,
}

export function Pages() {
  const Shown = PAGES[useGame((game) => game.page)]
  return <Shown />
}
