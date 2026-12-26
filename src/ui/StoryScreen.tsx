import { useEffect } from 'react'
import { FIRST, storyOf } from '../scenes'
import { skipLine, startScene } from '../scenes/clock'
import { coach, hearAgain, stopCoach } from '../speech/coach'
import { hearDadaJi, talk as startTalk } from '../speech/talk'
import { useGame } from '../store'
import { Caption } from './Caption'
import { Helpline } from './Helpline'
import { AgainIcon } from './icons'
import { SpeakPanel } from './SpeakPanel'
import { TalkPanel } from './TalkPanel'
import { TopBar } from './TopBar'

/** The words over any scene of the story: captions, the line to say, and the end. */
export function StoryScreen() {
  const screen = useGame((game) => game.screen)
  const beat = useGame((game) => game.beat)
  const aside = useGame((game) => game.aside)
  const said = useGame((game) => game.said)
  const { helpline, dadaJi } = useGame((game) => game.talk)
  const story = storyOf(screen)

  useEffect(() => {
    if (beat !== 'line' || !story || useGame.getState().said) return
    if (story.line) void coach(story.line)
    if (story.talk) void startTalk(story.talk)
    return stopCoach
  }, [beat, story])

  if (!story) return null
  const { line, talk } = story
  const childsTurn = beat === 'line' && !said
  function onHearAgain() {
    if (line) void hearAgain(line)
    if (talk) void hearDadaJi(talk)
  }
  const words = aside ?? story.captions[beat]
  return (
    <section>
      <TopBar
        scene={story.number}
        onHome={() => startScene('home')}
        onGoOn={() => skipLine(story)}
        onHearAgain={childsTurn && dadaJi === 'waiting' ? onHearAgain : undefined}
      />
      {words && <Caption key={words.voice} en={words.en} hi={words.hi} />}
      {helpline && <Helpline />}
      {beat === 'line' && !aside && line && <SpeakPanel line={line} />}
      {childsTurn && !aside && talk && <TalkPanel talk={talk} />}
      {beat === 'end' && (
        <div className="ending">
          <button className="play" onClick={() => startScene(FIRST)}>
            <AgainIcon />
            <b>Watch again</b>
          </button>
        </div>
      )}
    </section>
  )
}
