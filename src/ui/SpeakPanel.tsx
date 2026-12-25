import { takeTurn } from '../speech/turn'
import { useGame, type Mic } from '../store'
import { Marigold } from './Marigold'

const MIC_TEXT: Record<Mic, { en: string; hi: string }> = {
  off: { en: 'Listen first', hi: 'पहले सुनो' },
  ready: { en: 'Get ready…', hi: 'रुको, तैयार हो जाओ' },
  speak: { en: 'Speak now!', hi: 'अब बोलो!' },
  hearing: { en: 'I can hear you', hi: 'आवाज़ आ रही है' },
  missed: { en: 'I didn’t hear you. Try again', hi: 'आवाज़ नहीं आई, फिर से बोलो' },
  done: { en: 'Well said!', hi: 'शाबाश!' },
}

/** The line to say, with words that light up, and the flower that shows the mic. */
export function SpeakPanel({ line, hindi: hindiLine }: { line: string; hindi: string }) {
  const { mic, lit, hindi } = useGame()
  const text = MIC_TEXT[mic]
  const tryAgain = () => {
    if (mic === 'missed') void takeTurn(line)
  }
  return (
    <div className={`say is-${mic}`}>
      <div className="card">
        {hindi && <p className="meaning" lang="hi">{hindiLine}</p>}
        <p className="line" aria-label={line}>
          {line.split(' ').map((word, i) => (
            <span key={i} className={lit[i] ? 'lit' : ''}>{word}</span>
          ))}
        </p>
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
