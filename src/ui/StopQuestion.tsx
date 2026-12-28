import { STOP_QUESTION } from '../pages/homeWords'
import { goHome, keepPlaying } from '../scenes/stop'
import { HomeIcon, PlayIcon } from './icons'
import { MainButton, Panel, T } from './kit'

/** Over a story that stands still. The big button goes on, so a tap on Home by mistake costs nothing. */
export function StopQuestion() {
  return (
    <div className="stop" role="dialog" aria-modal="true" aria-labelledby="stop-question">
      <Panel className="sheet">
        <p id="stop-question"><T en={STOP_QUESTION.en} /></p>
        <MainButton icon={<PlayIcon />} en="Keep playing" onClick={keepPlaying} />
        <button className="second" onClick={goHome}>
          <HomeIcon />
          <T en="Go home" />
        </button>
      </Panel>
    </div>
  )
}
