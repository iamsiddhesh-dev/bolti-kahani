import { HomeScreen } from './scenes/home/HomeScreen'
import { ShoutScreen } from './scenes/shout/ShoutScreen'
import { wakeSound } from './sound'
import { Stage } from './stage/Stage'
import { useGame } from './store'

const SCREENS = { home: HomeScreen, shout: ShoutScreen }

export function App() {
  const Screen = SCREENS[useGame((game) => game.screen)]
  return (
    <main className="game" onPointerDown={wakeSound}>
      <div className="view">
        <Stage />
      </div>
      <Screen />
    </main>
  )
}
