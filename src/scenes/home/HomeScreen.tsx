import { useState } from 'react'
import { askForMic } from '../../speech/listen'
import { soundIsBack, wakeSound } from '../../sound'
import { useGame } from '../../store'
import { FIRST } from '..'
import { startScene } from '../clock'

export function HomeScreen() {
  const { ready, hindi } = useGame()
  const [starting, setStarting] = useState(false)

  async function start() {
    setStarting(true)
    void wakeSound()
    await askForMic()
    await wakeSound()
    await soundIsBack() // the first voice comes right away
    startScene(FIRST)
  }

  return (
    <section className="home">
      <div className="title">
        <h1>
          <span lang="hi">बोलती कहानी</span>
          <small>Bolti Kahani</small>
        </h1>
      </div>
      <div className="home-foot">
        <p className="story">
          <b>The Boy Who Cried Wolf</b>
          <span lang="hi">भेड़िया आया!</span>
        </p>
        <button className="play" disabled={!ready || starting} onClick={start}>
          <b>{ready ? 'Start the story' : 'Opening…'}</b>
          <i lang="hi">कहानी शुरू करो</i>
        </button>
        <div className="home-row">
          <p>
            Your voice moves the story.
            <br />
            <span lang="hi">कहानी आपकी आवाज़ से चलती है।</span>
          </p>
          <button
            className="switch"
            role="switch"
            aria-checked={hindi}
            onClick={() => useGame.setState({ hindi: !hindi })}
          >
            <i />
            <span>Hindi help</span>
          </button>
        </div>
      </div>
    </section>
  )
}
