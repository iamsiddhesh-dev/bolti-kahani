import type { FreeTalk } from '../scenes/scene'
import { hearDadaJi } from '../speech/talk'
import { useGame } from '../store'
import { SpeakerIcon } from './icons'
import { MicFlower } from './MicFlower'

const OWN_WORDS = { en: 'Speak! Use your own words', hi: 'बोलो! अपने शब्दों में' }

/** Only the flower. A card always means "say this", so there is one only when the child was quiet and needs a hint. */
export function TalkPanel({ talk }: { talk: FreeTalk }) {
  const { mic, hindi, talk: { hint } } = useGame()
  const hear = () => void hearDadaJi(talk)
  return (
    <div className={`say is-${mic} ${hint ? '' : 'is-free'}`}>
      {hint && (
        <div className="card">
          {hindi && <p className="meaning" lang="hi">{hint.hi}</p>}
          <p className="line">{hint.en}</p>
        </div>
      )}
      <MicFlower mic={mic} speak={hint ? undefined : OWN_WORDS} onTryAgain={hear} />
      {!hint && (
        <button className="hear" aria-label="Hear Dada ji again" onClick={hear}>
          <SpeakerIcon />
        </button>
      )}
    </div>
  )
}
