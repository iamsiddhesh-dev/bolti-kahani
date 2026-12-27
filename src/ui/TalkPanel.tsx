import { useLanguage } from '../progress'
import { meaningOf, type FreeTalk } from '../scenes/scene'
import { hearDadaJi } from '../speech/talk'
import { useGame } from '../store'
import { SpeakerIcon } from './icons'
import { MicFlower } from './MicFlower'

/** Only the flower. A card always means "say this", so there is one only when the child was quiet and needs a hint. */
export function TalkPanel({ talk }: { talk: FreeTalk }) {
  const { mic, talk: { hint } } = useGame()
  const language = useLanguage()
  const hear = () => void hearDadaJi(talk)
  return (
    <div className={`say is-${mic} ${hint ? '' : 'is-free'}`}>
      {hint && (
        <div className="card">
          {language !== 'en' && <p className="meaning" lang={language}>{meaningOf(hint, language)}</p>}
          <p className="line">{hint.en}</p>
        </div>
      )}
      <MicFlower mic={mic} speak={hint ? undefined : 'Speak! Use your own words'} onTryAgain={hear} />
      {!hint && (
        <button className="hear" aria-label="Hear Dada ji again" onClick={hear}>
          <SpeakerIcon />
        </button>
      )}
    </div>
  )
}
