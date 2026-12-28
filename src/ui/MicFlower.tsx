import type { English } from '../languages'
import type { Mic } from '../store'
import { T } from './kit'
import { Marigold } from './Marigold'

const MIC_TEXT: Record<Mic, English> = {
  off: 'Please listen first',
  next: 'Now you!',
  ready: 'Get ready…',
  speak: 'Please speak now!',
  hearing: 'I can hear you',
  missed: 'I didn’t hear you. Please try again',
  blocked: 'The mic is off',
  together: 'Please say it with me',
  done: 'Well said!',
}

type Props = { mic: Mic; speak?: English; onTryAgain: () => void }

/** The flower that shows the mic, with a few words. A tap tries again after a miss. */
export function MicFlower({ mic, speak = MIC_TEXT.speak, onTryAgain }: Props) {
  const isMissed = mic === 'missed' || mic === 'blocked'
  return (
    <button className={`mic is-${isMissed ? 'missed' : mic}`} onClick={() => isMissed && onTryAgain()}>
      <Marigold mic={mic} />
      <span className="mic-text" key={mic} role="status">
        <T en={mic === 'speak' ? speak : MIC_TEXT[mic]} />
      </span>
    </button>
  )
}
