import { useLanguage } from '../progress'
import { meaningOf, type FreeTalk } from '../scenes/scene'
import { hearPartner } from '../speech/talk'
import { useGame } from '../store'
import { SpeakerIcon } from './icons'
import { MicFlower } from './MicFlower'

/** A longer sentence gets smaller letters and two lines, or a small phone cuts it off. */
const MOST_LETTERS = 17

/** Only the flower. A card always means "say this", so there is one only when the child needs help. */
export function TalkPanel({ talk }: { talk: FreeTalk }) {
  const { mic, talk: { hint } } = useGame()
  const language = useLanguage()
  // What the child just said in their own language needs no meaning.
  const meaning = hint && language !== 'en' && meaningOf(hint, language)
  const hear = () => void hearPartner(talk)
  return (
    <div className={`say is-${mic} ${hint ? '' : 'is-free'}`}>
      {hint && (
        <div className="card">
          {meaning && <p className="meaning" lang={language}>{meaning}</p>}
          <p className={`line ${hint.en.length > MOST_LETTERS ? 'is-long' : ''}`}>{hint.en}</p>
        </div>
      )}
      <MicFlower mic={mic} speak={hint ? undefined : 'Please speak! Use your own words'} onTryAgain={hear} />
      {!hint && (
        <button className="hear" aria-label="Hear it again" onClick={hear}>
          <SpeakerIcon />
        </button>
      )}
    </div>
  )
}
