import { useEffect } from 'react'
import { endStory, openPage } from '../pages/open'
import { storyOf } from '../scenes'
import { skipLine } from '../scenes/clock'
import { coach, hearAgain, stopCoach } from '../speech/coach'
import { hearPartner, talk as startTalk } from '../speech/talk'
import { useGame } from '../store'
import { Caption } from './Caption'
import { Helpline } from './Helpline'
import { SpeakPanel } from './SpeakPanel'
import { TalkPanel } from './TalkPanel'
import { TopBar } from './TopBar'

/** The words over any scene of the story: captions, the line to say, and the end. */
export function StoryScreen() {
  const screen = useGame((game) => game.screen)
  const beat = useGame((game) => game.beat)
  const aside = useGame((game) => game.aside)
  const said = useGame((game) => game.said)
  const { helpline, partner } = useGame((game) => game.talk)
  const story = storyOf(screen)

  useEffect(() => {
    if (beat !== 'line' || !story || useGame.getState().said) return
    if (story.line) void coach(story.line)
    if (story.talk) void startTalk(story.talk)
    return stopCoach
  }, [beat, story])

  useEffect(() => {
    if (beat === 'end') void endStory()
  }, [beat])

  if (!story) return null
  const { line, talk } = story
  const childsTurn = beat === 'line' && !said
  function onHearAgain() {
    if (line) void hearAgain(line)
    if (talk) void hearPartner(talk)
  }
  const words = aside ?? story.captions[beat]
  return (
    <section>
      <TopBar
        scene={story.number}
        onHome={() => openPage('home')}
        onGoOn={() => skipLine(story)}
        onHearAgain={childsTurn && partner === 'waiting' ? onHearAgain : undefined}
      />
      {words && <Caption key={words.voice} {...words} />}
      {helpline && <Helpline />}
      {beat === 'line' && !aside && line && <SpeakPanel line={line} />}
      {childsTurn && !aside && talk && <TalkPanel talk={talk} />}
    </section>
  )
}
