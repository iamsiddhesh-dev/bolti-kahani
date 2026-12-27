import { useEffect, useState, type ReactNode } from 'react'
import type { English } from '../languages'
import { useProgress } from '../progress'
import { line } from '../scenes/morning/words'
import { lineVoice, narrated, promptOf } from '../scenes/scene'
import { wakeSound } from '../sound'
import { NOW_YOU } from '../speech/coach'
import { useGame } from '../store'
import { STORY } from '../story'
import { NextIcon, PlayIcon, SpeakerIcon } from '../ui/icons'
import { Both, Finger, MainButton, Page, Panel, T } from '../ui/kit'
import { Marigold } from '../ui/Marigold'
import { FlowerIcon } from '../ui/Toran'
import { say } from '../voices'
import './howto.css'
import { listen, move, speak } from './howtoWords'
import { openPage, startStory } from './open'
import sheep from './pictures/howto-sheep.webp'

type Step = {
  en: English
  /** What is said first, in the picked language. */
  voices: () => string[]
  /** How long each moment of the little show stays, in ms. It goes round for ever. */
  moments: number[]
  Show: (props: { moment: number }) => ReactNode
}

const STEPS: Step[] = [
  {
    en: listen.en,
    voices: () => [narrated(listen)],
    moments: [],
    Show: () => <img src={STORY.picture} alt="" />,
  },
  {
    en: speak.en,
    voices: () => [narrated(speak), ...promptOf(line), narrated(NOW_YOU)],
    moments: [1500, 3600],
    Show: ({ moment }) => (
      <div className={`howto-turn ${moment ? 'is-speak' : 'is-ready'}`}>
        <LineToSay lit={0} />
        <Marigold mic={moment ? 'speak' : 'ready'} />
      </div>
    ),
  },
  {
    en: move.en,
    voices: () => [lineVoice(line), narrated(move)],
    moments: [900, 420, 700, 4200],
    Show: ({ moment }) => (
      <div className={`howto-coming ${moment === 3 ? 'is-done' : ''}`}>
        <LineToSay lit={moment} />
        <div className="howto-hill">
          {[0, 1, 2].map((i) => (
            <img key={i} src={sheep} alt="" />
          ))}
        </div>
      </div>
    ),
  },
]

/** The first line of the story, as the child will see it there. */
const LineToSay = ({ lit }: { lit: number }) => (
  <p className="line">
    <Both en={line.en}>
      {line.en.split(' ').map((word, i) => (
        <span key={i} className={i < lit ? 'lit' : ''}>{word}</span>
      ))}
    </Both>
  </p>
)

/** Says the voices once, then moves the show on, round and round. */
function useShow({ voices, moments }: Step) {
  const [told, setTold] = useState(false)
  const [moment, setMoment] = useState(0)
  const [times, setTimes] = useState(0)

  // The next voice, the home button and the start of the story each stop this voice. Stopping it
  // here too would cut off the first words of the story.
  useEffect(() => {
    let isOver = false
    let timer = 0
    const show = (next: number) => {
      setMoment(next)
      timer = window.setTimeout(() => show((next + 1) % moments.length), moments[next])
    }
    setTold(false)
    setMoment(0)
    void wakeSound()
    void say(...voices()).then(() => {
      if (isOver) return
      setTold(true)
      if (moments.length) show(1)
    })
    return () => {
      isOver = true
      clearTimeout(timer)
    }
  }, [voices, moments, times])

  return { told, moment, again: () => setTimes(times + 1) }
}

/**
 * Three cards, one at a time: listen, speak, and see what it does. The first time they lead into the story.
 * Later they only explain, and go back home. The cross leaves at any time.
 */
export function HowtoPage() {
  const isFirstTime = !useProgress((progress) => progress.welcomed)
  const ready = useGame((game) => game.ready)
  const [at, setAt] = useState(0)
  const [starting, setStarting] = useState(false)
  const step = STEPS[at]
  const { told, moment, again } = useShow(step)
  const isLast = at === STEPS.length - 1

  function start() {
    setStarting(true)
    void startStory()
  }

  function close() {
    useProgress.setState({ welcomed: true })
    openPage('home')
  }

  return (
    <Page name="howto" title="How to play" onClose={close}>
      <Panel key={at} className={`howto-${at + 1}`} title={step.en}>
        <div className="howto-show">
          <step.Show moment={moment} />
        </div>
        {isLast && (
          <p className="howto-daily">
            <FlowerIcon />
            <T en="Every day you play, a flower opens." />
          </p>
        )}
        <button className="hear" aria-label="Hear it" onClick={again}>
          <SpeakerIcon />
        </button>
      </Panel>
      <div className="garland" role="img" aria-label={`Step ${at + 1} of ${STEPS.length}`}>
        {STEPS.map((each, i) => (
          <i key={each.en} className={i < at ? 'past' : i === at ? 'now' : ''} />
        ))}
      </div>
      <div className="foot">
        {at > 0 && (
          <button className="round is-back" aria-label="Go back" onClick={() => setAt(at - 1)}>
            <NextIcon />
          </button>
        )}
        {isLast && !isFirstTime ? (
          <MainButton en="Got it!" onClick={close} />
        ) : isLast ? (
          <MainButton icon={<PlayIcon />} en="Start the story" disabled={!ready || starting} onClick={start}>
            {told && ready && !starting && <Finger after={2500} />}
          </MainButton>
        ) : (
          <MainButton icon={<NextIcon />} en="Next" onClick={() => setAt(at + 1)}>
            {told && <Finger after={2500} />}
          </MainButton>
        )}
      </div>
    </Page>
  )
}
