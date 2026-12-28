import { translate } from '../languages'
import { useLanguage } from '../progress'
import type { Line } from '../scenes/scene'
import { hearLine } from '../speech/coach'
import { useGame } from '../store'
import { SayLine, Turn } from './Turn'

/** The line to say, what it means, and the flower that shows the mic. */
export function SpeakPanel({ line }: { line: Line }) {
  const mic = useGame((game) => game.mic)
  const lit = useGame((game) => game.lit)
  const language = useLanguage()
  return (
    <Turn mic={mic} onHear={() => void hearLine(line)}>
      {language !== 'en' && <p className="means" lang={language}>{translate(line.en, language)}</p>}
      <SayLine en={line.en} lit={lit} />
    </Turn>
  )
}
