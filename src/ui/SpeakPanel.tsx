import type { Line } from '../scenes/scene'
import { hearLine } from '../speech/coach'
import { useGame } from '../store'
import { SpeakerIcon } from './icons'
import { MicFlower } from './MicFlower'

/** The line to say, with words that light up, and the flower that shows the mic. */
export function SpeakPanel({ line }: { line: Line }) {
  const { mic, lit, hindi, said } = useGame()
  const hear = () => void hearLine(line)
  return (
    <div className={`say is-${mic}`}>
      <div className="card">
        {hindi && <p className="meaning" lang="hi">{line.hi}</p>}
        <p className="line" aria-label={line.en}>
          {line.en.split(' ').map((word, i) => (
            <span key={i} className={lit[i] ? 'lit' : ''}>{word}</span>
          ))}
        </p>
        {!said && (
          <button className="hear" aria-label="Hear it" onClick={hear}>
            <SpeakerIcon />
          </button>
        )}
      </div>
      <MicFlower mic={mic} onTryAgain={hear} />
    </div>
  )
}
