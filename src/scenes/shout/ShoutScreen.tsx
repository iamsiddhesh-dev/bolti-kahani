import { useEffect } from 'react'
import { endTurn, takeTurn } from '../../speech/turn'
import { useGame } from '../../store'
import { Caption } from '../../ui/Caption'
import { AgainIcon } from '../../ui/icons'
import { SpeakPanel } from '../../ui/SpeakPanel'
import { TopBar } from '../../ui/TopBar'
import { LINE, skipLine, startShout } from './timeline'

/** Scene 2: the boy is bored, so he shouts "Wolf! Wolf!" as a trick. */
export function ShoutScreen() {
  const beat = useGame((game) => game.beat)

  useEffect(() => {
    if (beat !== 'line' || useGame.getState().said) return
    void takeTurn(LINE)
    return endTurn
  }, [beat])

  return (
    <section>
      <TopBar scene={2} onHome={() => useGame.setState({ screen: 'home', help: false })} onGoOn={skipLine} />
      {beat === 'intro' && (
        <Caption
          en="The boy was bored. “I will play a trick!”"
          hi="लड़का ऊब गया था। “चलो, एक शरारत करते हैं!”"
        />
      )}
      {beat === 'line' && <SpeakPanel line={LINE} hindi="भेड़िया! भेड़िया!" />}
      {beat === 'wolf' && (
        <Caption
          en="There was no wolf. But someone heard him…"
          hi="भेड़िया था ही नहीं। पर किसी ने सुन लिया…"
        />
      )}
      {beat === 'end' && (
        <div className="ending">
          <button className="play" onClick={startShout}>
            <AgainIcon />
            <b>Watch again</b>
          </button>
        </div>
      )}
    </section>
  )
}
