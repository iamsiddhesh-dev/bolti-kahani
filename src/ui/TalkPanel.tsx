import { useLanguage } from '../progress'
import { meaningOf, type FreeTalk } from '../scenes/scene'
import { hearPartner } from '../speech/talk'
import { useGame } from '../store'
import { SayLine, Turn } from './Turn'

/** Only the flower. Words in this place always mean "say this", so they come only when the child needs help. */
export function TalkPanel({ talk }: { talk: FreeTalk }) {
  const mic = useGame((game) => game.mic)
  const hint = useGame((game) => game.talk.hint)
  const language = useLanguage()
  // What the child just said in their own language needs no meaning.
  const meaning = hint && language !== 'en' && meaningOf(hint, language)
  return (
    <Turn mic={mic} speak={hint ? undefined : 'Please speak! Use your own words'} onHear={() => void hearPartner(talk)}>
      {hint && (
        <>
          {meaning && <p className="means" lang={language}>{meaning}</p>}
          <SayLine en={hint.en} lit={mic === 'done' ? hint.en.split(' ').map(() => true) : undefined} />
        </>
      )}
    </Turn>
  )
}
