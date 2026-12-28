import { useGame } from '../store'
import { Garland } from './Garland'
import { CloseIcon, HelpIcon, HomeIcon, NextIcon, SpeakerIcon } from './icons'
import { Panel, RowButton, T } from './kit'

type Props = {
  /** How far the child has come, and how far it goes. */
  open: number
  count: number
  label: string
  onHome: () => void
  onGoOn: () => void
  onHearAgain?: () => void
}

/** The way home, the garland, and help. The same in the stories and in the practice. */
export function TopBar({ open, count, label, onHome, onGoOn, onHearAgain }: Props) {
  const help = useGame((game) => game.help)
  const showHelp = (help: boolean) => useGame.setState({ help })
  return (
    <header className="top">
      <button className="round" aria-label="Go to first screen" onClick={onHome}>
        <HomeIcon />
      </button>
      <Garland count={count} open={open} label={label} />
      <button className="round" aria-label="Help" aria-expanded={help} onClick={() => showHelp(!help)}>
        {help ? <CloseIcon /> : <HelpIcon />}
      </button>
      {help && (
        <Panel className="help-menu">
          {onHearAgain && (
            <RowButton icon={<SpeakerIcon />} onClick={onHearAgain}>
              <T en="Hear it again" />
            </RowButton>
          )}
          <RowButton
            icon={<NextIcon />}
            onClick={() => {
              showHelp(false)
              onGoOn()
            }}
          >
            <T en="Mic not working? Go on" />
          </RowButton>
        </Panel>
      )}
    </header>
  )
}
