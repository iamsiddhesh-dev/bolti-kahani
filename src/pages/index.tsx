import type { ComponentType } from 'react'
import { useGame } from '../store'
import { CardPage } from './CardPage'
import { FlowersPage } from './FlowersPage'
import { HomePage } from './HomePage'
import { HowtoPage } from './HowtoPage'
import type { PageName } from './open'
import { SettingsPage } from './SettingsPage'
import { WelcomePage } from './WelcomePage'

const PAGES: Record<PageName, ComponentType> = {
  welcome: WelcomePage,
  howto: HowtoPage,
  home: HomePage,
  flowers: FlowersPage,
  card: CardPage,
  settings: SettingsPage,
}

export function Pages() {
  const Shown = PAGES[useGame((game) => game.page)]
  return <Shown />
}
