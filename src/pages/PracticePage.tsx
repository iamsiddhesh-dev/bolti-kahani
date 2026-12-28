import { useEffect, useRef, useState } from 'react'
import { translate } from '../languages'
import { useLanguage, useProgress } from '../progress'
import { promptOf } from '../scenes/scene'
import { stopCoach } from '../speech/coach'
import { hearPractice, practise } from '../speech/practice'
import { skipTurn } from '../speech/turn'
import { useGame } from '../store'
import { Caption } from '../ui/Caption'
import { TopBar } from '../ui/TopBar'
import { SayLine, Turn } from '../ui/Turn'
import { loadVoices } from '../voices'
import { endPractice, openPage } from './open'
import { linesToPractise } from './practiceLines'

/** Long enough to see the flower fly up to the garland. */
const WELL_SAID_MS = 1700

/** Up to five lines they know from the stories. They see what it means and say the English from memory. */
export function PracticePage() {
  const [lines] = useState(() => linesToPractise(useProgress.getState()))
  const [at, setAt] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const hasSpoken = useRef(false)
  const { mic, lit, said, aside } = useGame()
  const language = useLanguage()
  const line = lines[at]
  const [look] = useState(() => ({ onOpen: setIsOpen, onSpoke: () => void (hasSpoken.current = true) }))

  useEffect(() => {
    void loadVoices(lines.flatMap(promptOf))
  }, [lines])

  useEffect(() => {
    void practise(line, look)
    return stopCoach
  }, [line, look])

  useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => {
      if (at + 1 < lines.length) setAt(at + 1)
      else void endPractice(hasSpoken.current)
    }, WELL_SAID_MS)
    return () => clearTimeout(timer)
  }, [said, at, lines])

  const hear = () => void hearPractice(line, look)
  return (
    <section>
      <TopBar
        count={lines.length}
        open={at + (said ? 1 : 0)}
        label={`Line ${at + 1} of ${lines.length}`}
        onHome={() => openPage('home')}
        onGoOn={() => {
          stopCoach()
          skipTurn(line.en)
        }}
        onHearAgain={said ? undefined : hear}
      />
      {aside ? (
        <Caption {...aside} />
      ) : (
        <Turn mic={mic} onHear={hear}>
          {language !== 'en' && <p className="means is-big" lang={language}>{translate(line.en, language)}</p>}
          <SayLine en={line.en} lit={lit} isShut={!isOpen && !said} />
        </Turn>
      )}
    </section>
  )
}
