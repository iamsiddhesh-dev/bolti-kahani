import { SCENES } from './scenes'
import { wakeSound } from './sound'
import { Stage } from './stage/Stage'
import { useGame } from './store'

export function App() {
  const { Screen } = SCENES[useGame((game) => game.screen)]
  return (
    <main className="game" onClick={() => void wakeSound()}>
      <div className="view">
        <Stage />
      </div>
      <Screen />
    </main>
  )
}
