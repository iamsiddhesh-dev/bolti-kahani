import type { Line } from '../scenes/scene'
import { hearLine } from '../speech/coach'
import { useGame, type Mic } from '../store'
import { SpeakerIcon } from './icons'
import { Marigold } from './Marigold'

const MIC_TEXT: Record<Mic, { en: string; hi: string }> = {
  off: { en: 'Listen first', hi: 'पहले सुनो' },
  ready: { en: 'Get ready…', hi: 'रुको, तैयार हो जाओ' },
  speak: { en: 'Speak now!', hi: 'अब बोलो!' },
  hearing: { en: 'I can hear you', hi: 'आवाज़ आ रही है' },
  missed: { en: 'I didn’t hear you. Try again', hi: 'आवाज़ नहीं आई, फिर से बोलो' },
  together: { en: 'Say it with me', hi: 'मेरे साथ बोलो' },
  done: { en: 'Well said!', hi: 'शाबाश!' },
}

/** The line to say, with words that light up, and the flower that shows the mic. */
export function SpeakPanel({ line }: { line: Line }) {
  const { mic, lit, hindi, said } = useGame()
  const text = MIC_TEXT[mic]
  const tryAgain = () => {
    if (mic === 'missed') void hearLine(line)
  }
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
          <button className="hear" aria-label="Hear it" onClick={() => void hearLine(line)}>
            <SpeakerIcon />
          </button>
        )}
      </div>
      <button className={`mic is-${mic}`} onClick={tryAgain} aria-label={text.en}>
        <Marigold mic={mic} />
        <span className="mic-text" key={mic} role="status">
          <b>{text.en}</b>
          <i lang="hi">{text.hi}</i>
        </span>
      </button>
    </div>
  )
}
