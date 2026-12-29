import { SCENES } from './scenes'
import { touchVillage } from './scenes/home/touch'
import { wakeSound } from './sound'
import { Stage } from './stage/Stage'
import { useGame } from './store'
import { Air } from './ui/air/Air'
import { openCurtain } from './ui/curtain'
import { OrNothing } from './ui/OrNothing'
import { T } from './ui/kit'
import { petalsFromTaps } from './ui/petals'
import { Sky } from './ui/Sky'

export function App() {
  const screen = useGame((game) => game.screen)
  const page = useGame((game) => game.page)
  const flying = useGame((game) => game.flying)
  const open = useGame((game) => game.open)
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
      <div className="village">
        <div className="view" onClick={isHome ? touchVillage : undefined}>
          <OrNothing onProblem={openCurtain}>
            <Stage />
          </OrNothing>
        </div>
        {isHome && <Sky page={page} />}
      </div>
      {/* Behind the curtain, so the browser gets the letters of this language in time. */}
      {!open && <p aria-hidden><T en="Today’s practice" /></p>}
      {open && <Screen />}
      {open && (flying || (isHome && page === 'home')) && <Air />}
    </main>
  )
}
