import type { ReactNode } from 'react'
import type { English } from '../languages'
import type { Mic } from '../store'
import { SpeakerIcon } from './icons'
import { Panel, T } from './kit'
import { looksLike, MicFlower } from './MicFlower'

const LABELS: Record<Mic, English> = {
  off: 'Please listen first',
  next: 'Now you!',
  ready: 'Get ready…',
  speak: 'Please speak now!',
  hearing: 'I can hear you',
  missed: 'I didn’t hear you. Please try again',
  blocked: 'The mic is off',
  offline: 'There is no internet. Please try again in a little while',
  resting: 'The mic is resting for today. Please tap “Go on”',
  together: 'Please say it with me',
  done: 'Well said!',
}

type Props = {
  mic: Mic
  /** Said under the open flower, if the usual words are not enough. */
  speak?: English
  onHear: () => void
  /** What to say. Nothing if they use their own words. */
  children?: ReactNode
}

/**
 * The one place where a child speaks: a line, a free talk and the practice all use it, so the flower never changes its size or
 * its place. A tap on it tries again after a miss.
 */
export function Turn({ mic, speak = LABELS.speak, onHear, children }: Props) {
  const isMissed = looksLike(mic) === 'missed'
  const isDone = mic === 'done'
  return (
    <Panel className="sheet">
      <div className={`turn is-${looksLike(mic)} ${children ? '' : 'is-free'}`}>
        {children && <div className="words">{children}</div>}
        <button className="round" aria-label="Hear it again" disabled={isDone} onClick={onHear}>
          <SpeakerIcon />
        </button>
        <button className="turn-mic" aria-label="Mic" onClick={() => isMissed && onHear()}>
          <MicFlower mic={mic} />
        </button>
        <p className="turn-label" role="status">
          <T key={mic} en={mic === 'speak' ? speak : LABELS[mic]} />
        </p>
      </div>
    </Panel>
  )
}

/** A longer sentence of the child's own gets smaller letters. */
const MOST_LETTERS = 34

type LineProps = {
  en: string
  /** Which words were heard. */
  lit?: boolean[]
  /** The practice: every word is shut until it is said. */
  isShut?: boolean
}

/** The English words to say. Each one lights up as it is heard. */
export const SayLine = ({ en, lit = [], isShut }: LineProps) => (
  <p className={`line ${isShut ? 'is-shut' : ''} ${en.length > MOST_LETTERS ? 'is-long' : ''}`} lang="en" aria-label={en}>
    {en.split(' ').map((word, i) => (
      <span key={i} className={lit[i] ? 'lit' : ''}>{word}</span>
    ))}
  </p>
)
