import { scenesOf, storyWith } from '../scenes'
import { useGame } from '../store'
import { CloseIcon, HelpIcon, HomeIcon, NextIcon, SpeakerIcon } from './icons'
import { T } from './kit'

/** A flower on a string for every scene: how far the story has gone. */
function Garland({ scene }: { scene: number }) {
  const story = useGame((game) => storyWith(game.screen))
  const length = story ? scenesOf(story).length : 0
  return (
    <div className="garland" role="img" aria-label={`Scene ${scene} of ${length}`}>
      {Array.from({ length }, (_, i) => (
        <i key={i} className={i + 1 < scene ? 'past' : i + 1 === scene ? 'now' : ''} />
      ))}
    </div>
  )
}

type Props = { scene: number; onHome: () => void; onGoOn: () => void; onHearAgain?: () => void }

export function TopBar({ scene, onHome, onGoOn, onHearAgain }: Props) {
  const help = useGame((game) => game.help)
  const showHelp = (open: boolean) => useGame.setState({ help: open })
  return (
    <header className="top">
      <button className="round" aria-label="Go to first screen" onClick={onHome}>
        <HomeIcon />
      </button>
      <Garland scene={scene} />
      <button className="round" aria-label="Help" aria-expanded={help} onClick={() => showHelp(!help)}>
        {help ? <CloseIcon /> : <HelpIcon />}
      </button>
      {help && (
        <div className="help-menu">
          {onHearAgain && (
            <button onClick={onHearAgain}>
              <SpeakerIcon />
              <T en="Hear it again" />
            </button>
          )}
          <button
            onClick={() => {
              showHelp(false)
              onGoOn()
            }}
          >
            <NextIcon />
            <T en="Mic not working? Go on" />
          </button>
        </div>
      )}
    </header>
  )
}
