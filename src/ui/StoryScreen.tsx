import { useEffect } from 'react'
import { endStory } from '../pages/open'
import { scenesOf, storyOf, storyWith } from '../scenes'
import { skipLine } from '../scenes/clock'
import { askToStop } from '../scenes/stop'
import { coach, hearAgain, stopCoach } from '../speech/coach'
import { hearPartner, talk as startTalk } from '../speech/talk'
import { useGame } from '../store'
import { Caption } from './Caption'
import { Helpline, HelplineButton } from './Helpline'
import { SpeakPanel } from './SpeakPanel'
import { StopQuestion } from './StopQuestion'
import { TalkPanel } from './TalkPanel'
import { TopBar } from './TopBar'

/** The words over any scene of the story: captions, the line to say, and the end. */
export function StoryScreen() {
  const screen = useGame((game) => game.screen)
  const beat = useGame((game) => game.beat)
  const aside = useGame((game) => game.aside)
  const said = useGame((game) => game.said)
  const stopping = useGame((game) => game.stopping)
  const { helpline, helping, partner } = useGame((game) => game.talk)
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
  if (stopping) {
    return (
      <section>
        {helping ? <Helpline /> : <StopQuestion />}
        {helpline && !helping && <HelplineButton />}
      </section>
    )
  }
  const { line, talk } = story
  const isTurn = beat === 'line' && !aside
  function onHearAgain() {
    if (line) void hearAgain(line)
    if (talk) void hearPartner(talk)
  }
  const words = aside ?? story.captions[beat]
  const count = scenesOf(storyWith(screen)!).length
  // The flower of a scene opens when the child has spoken in it.
  const open = story.number - (said ? 0 : 1)
  return (
    <section>
      <TopBar
        count={count}
        open={open}
        label={`Scene ${story.number} of ${count}`}
        onHome={askToStop}
        onGoOn={() => skipLine(story)}
        onHearAgain={beat === 'line' && !said && partner === 'waiting' ? onHearAgain : undefined}
      />
      {words && <Caption key={words.voice} {...words} />}
      {helpline && <HelplineButton />}
      {isTurn && line && <SpeakPanel line={line} />}
      {isTurn && talk && <TalkPanel talk={talk} />}
    </section>
  )
}
