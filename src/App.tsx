import { SCENES } from './scenes'
import { touchVillage } from './scenes/home/touch'
import { wakeSound } from './sound'
import { Stage } from './stage/Stage'
import { useGame } from './store'
import { petalsFromTaps } from './ui/petals'
import { Sky } from './ui/Sky'

export function App() {
  const screen = useGame((game) => game.screen)
  const page = useGame((game) => game.page)
  const { Screen } = SCENES[screen]
  const isHome = screen === 'home'
  return (
    <main
      className="game"
      onClick={(tap) => {
        void wakeSound()
        if (isHome) petalsFromTaps(tap)
      }}
    >
      <div className="view" onClick={isHome ? touchVillage : undefined}>
        <Stage />
      </div>
      {isHome && <Sky isEvening={page === 'open'} />}
      <Screen />
    </main>
  )
}
