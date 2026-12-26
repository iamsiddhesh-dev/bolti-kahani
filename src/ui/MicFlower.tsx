import type { Mic } from '../store'
import { Marigold } from './Marigold'

type Text = { en: string; hi: string }
const MIC_TEXT: Record<Mic, Text> = {
  off: { en: 'Listen first', hi: 'पहले सुनो' },
  ready: { en: 'Get ready…', hi: 'रुको, तैयार हो जाओ' },
  speak: { en: 'Speak now!', hi: 'अब बोलो!' },
  hearing: { en: 'I can hear you', hi: 'आवाज़ आ रही है' },
  missed: { en: 'I didn’t hear you. Try again', hi: 'आवाज़ नहीं आई, फिर से बोलो' },
  together: { en: 'Say it with me', hi: 'मेरे साथ बोलो' },
  done: { en: 'Well said!', hi: 'शाबाश!' },
}

type Props = { mic: Mic; speak?: Text; onTryAgain: () => void }

/** The flower that shows the mic, with a few words. A tap tries again after a miss. */
export function MicFlower({ mic, speak = MIC_TEXT.speak, onTryAgain }: Props) {
  const text = mic === 'speak' ? speak : MIC_TEXT[mic]
  return (
    <button className={`mic is-${mic}`} onClick={() => mic === 'missed' && onTryAgain()} aria-label={text.en}>
      <Marigold mic={mic} />
      <span className="mic-text" key={mic} role="status">
        <b>{text.en}</b>
        <i lang="hi">{text.hi}</i>
      </span>
    </button>
  )
}
