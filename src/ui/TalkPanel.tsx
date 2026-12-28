import { useLanguage } from '../progress'
import { meaningOf, type FreeTalk } from '../scenes/scene'
import { hearPartner } from '../speech/talk'
import { useGame } from '../store'
import { SayLine, Turn } from './Turn'

/** What they were asked, and the flower. A line stands here only when the child needs help, because a line always means "say this". */
export function TalkPanel({ talk }: { talk: FreeTalk }) {
  const mic = useGame((game) => game.mic)
  const { hint, question } = useGame((game) => game.talk)
  const language = useLanguage()
  const words = hint ?? question
  // What the child just said in their own language needs no meaning.
  const meaning = words && language !== 'en' && meaningOf(words, language)
  const means = meaning && <p className="means" lang={language}>{meaning}</p>
  return (
    <Turn mic={mic} speak={hint ? undefined : 'Please speak! Use your own words'} onHear={() => void hearPartner(talk)}>
      {hint ? (
        <>
          {means}
          <SayLine en={hint.en} lit={mic === 'done' ? hint.en.split(' ').map(() => true) : undefined} />
        </>
      ) : (
        <>
          <p className="asked" lang="en">{question?.en}</p>
          {means}
        </>
      )}
    </Turn>
  )
}
