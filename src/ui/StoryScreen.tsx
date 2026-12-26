import { useEffect } from 'react'
import { FIRST, storyOf } from '../scenes'
import { skipLine, startScene } from '../scenes/clock'
import { coach, hearAgain, stopCoach } from '../speech/coach'
import { useGame } from '../store'
import { Caption } from './Caption'
import { AgainIcon } from './icons'
import { SpeakPanel } from './SpeakPanel'
import { TopBar } from './TopBar'

/** The words over any scene of the story: captions, the line to say, and the end. */
export function StoryScreen() {
  const screen = useGame((game) => game.screen)
  const beat = useGame((game) => game.beat)
  const aside = useGame((game) => game.aside)
  const said = useGame((game) => game.said)
  const story = storyOf(screen)

  useEffect(() => {
    if (beat !== 'line' || !story || useGame.getState().said) return
    void coach(story.line)
    return stopCoach
  }, [beat, story])

  if (!story) return null
  const { line } = story
  const words = aside ?? story.captions[beat]
  return (
    <section>
      <TopBar
        scene={beat === story.bridge ? story.number - 1 : story.number}
        onHome={() => startScene('home')}
        onGoOn={() => skipLine(story)}
        onHearAgain={beat === 'line' && !said ? () => void hearAgain(line) : undefined}
      />
      {words && <Caption key={words.voice} en={words.en} hi={words.hi} />}
      {beat === 'line' && !aside && <SpeakPanel line={line} />}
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
