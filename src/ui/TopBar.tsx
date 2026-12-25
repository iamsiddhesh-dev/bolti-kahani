import { useGame } from '../store'
import { CloseIcon, HelpIcon, HomeIcon, NextIcon, SpeakerIcon } from './icons'

const SCENES = 7

/** Seven flowers on a string: how far the story has gone. */
function Garland({ scene }: { scene: number }) {
  return (
    <div className="garland" role="img" aria-label={`Scene ${scene} of ${SCENES}`}>
      {Array.from({ length: SCENES }, (_, i) => (
        <i key={i} className={i + 1 < scene ? 'past' : i + 1 === scene ? 'now' : ''} />
      ))}
    </div>
  )
}

type Props = { scene: number; onHome: () => void; onGoOn: () => void; onHearAgain?: () => void }

export function TopBar({ scene, onHome, onGoOn, onHearAgain }: Props) {
  const { help, hindi } = useGame()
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
              <span>
                <b>Hear it again</b>
                <i lang="hi">फिर से सुनो</i>
              </span>
            </button>
          )}
          <button onClick={() => useGame.setState({ hindi: !hindi })}>
            <em lang="hi">अ</em>
            <span>
              <b>Hindi help</b>
              <i lang="hi">हिंदी में देखो</i>
            </span>
          </button>
          <button
            onClick={() => {
              showHelp(false)
              onGoOn()
            }}
          >
            <NextIcon />
            <span>
              <b>Mic not working? Go on</b>
              <i lang="hi">माइक नहीं चल रहा? आगे बढ़ो</i>
            </span>
          </button>
        </div>
      )}
    </header>
  )
}
