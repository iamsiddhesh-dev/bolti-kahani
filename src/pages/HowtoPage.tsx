import { useEffect, useState, type ReactNode } from 'react'
import type { English } from '../languages'
import { line } from '../scenes/morning/words'
import { lineVoice, narrated } from '../scenes/scene'
import { wakeSound } from '../sound'
import { STORIES } from '../story'
import { FlowerIcon } from '../ui/Flower'
import { NextIcon } from '../ui/icons'
import { Both, Finger, MainButton, Page, Panel, T } from '../ui/kit'
import { Marigold } from '../ui/Marigold'
import { say } from '../voices'
import './howto.css'
import { listen, move, speak } from './howtoWords'
import { openPage } from './open'
import sheep from './pictures/howto-sheep.webp'

/** The boy cut out of the story's picture, saying the first line of the story. */
const Boy = ({ children }: { children?: ReactNode }) => (
  <div className="howto-boy">
    <i style={{ backgroundImage: `url(${STORIES.wolf.picture})` }} />
    {children}
  </div>
)
const Bubble = ({ lit }: { lit: number }) => (
  <p className="howto-bubble">
    <Both en={line.en}>
      {line.en.split(' ').map((word, i) => (
        <span key={i} className={i < lit ? 'lit' : ''}>{word} </span>
      ))}
    </Both>
  </p>
)

type Step = {
  words: { voice: string; told: true; en: English }
  /** How long each moment of the little show stays, in ms. It goes round for ever. */
  moments: number[]
  /** The moment the boy speaks. */
  speaksAt?: number
  Show: (props: { moment: number }) => ReactNode
}

const STEPS: Step[] = [
  {
    words: listen,
    moments: [],
    Show: () => (
      <div className="howto-story">
        <img src={STORIES.wolf.picture} alt="" />
        <em /><em /><em />
      </div>
    ),
  },
  {
    words: speak,
    moments: [1700, 1100, 600, 600, 2600],
    speaksAt: 2,
    Show: ({ moment }) => (
      <>
        <Boy>{moment >= 2 && <Bubble lit={moment - 1} />}</Boy>
        <div className="howto-flower">
          <Marigold mic={moment === 0 ? 'off' : moment < 4 ? 'speak' : 'done'} />
        </div>
      </>
    ),
  },
  {
    words: move,
    moments: [900, 500, 600, 4200],
    Show: ({ moment }) => (
      <>
        <Boy><Bubble lit={moment} /></Boy>
        <div className={`howto-sheep ${moment === 3 ? 'is-here' : ''}`}>
          {[0, 1, 2].map((i) => <img key={i} src={sheep} alt="" />)}
        </div>
      </>
    ),
  },
]

/** After this many rounds the boy only moves his lips. */
const SPEAKS_TIMES = 2

/** Says the words once, then moves the show on, round and round. The mic is never on here. */
function useShow({ words, moments, speaksAt }: Step) {
  const [told, setTold] = useState(false)
  const [moment, setMoment] = useState(0)
  useEffect(() => {
    let isOver = false
    let timer = 0
    let spoken = 0
    const show = (next: number) => {
      setMoment(next)
      if (next === speaksAt && spoken++ < SPEAKS_TIMES) void say(lineVoice(line))
      timer = window.setTimeout(() => show((next + 1) % moments.length), moments[next])
    }
    setTold(false)
    setMoment(0)
    void wakeSound()
    void say(narrated(words)).then(() => {
      if (isOver) return
      setTold(true)
      if (moments.length) show(0)
    })
    return () => {
      isOver = true
      clearTimeout(timer)
    }
  }, [words, moments, speaksAt])
  return { told, moment }
}

/** Three cards, one at a time: listen, speak, and see what it does. They only show it, nobody has to do anything. */
export function HowtoPage() {
  const [at, setAt] = useState(0)
  const step = STEPS[at]
  const { told, moment } = useShow(step)
  const isLast = at === STEPS.length - 1
  const close = () => openPage('home')
  return (
    <Page name="howto" title="How to play" onClose={close}>
      <Panel key={at} title={step.words.en}>
        <div className="howto-show">
          <span className="howto-tag"><T en="Just watch" /></span>
          <step.Show moment={moment} />
        </div>
        {isLast && (
          <p className="howto-daily">
            <FlowerIcon />
            <T en="Every day you play, a flower opens." />
          </p>
        )}
      </Panel>
      <div className="garland" role="img" aria-label={`Step ${at + 1} of ${STEPS.length}`}>
        {STEPS.map(({ words }, i) => (
          <i key={words.en} className={i < at ? 'past' : i === at ? 'now' : ''} />
        ))}
      </div>
      <div className="foot">
        {at > 0 && (
          <button className="round is-back" aria-label="Go back" onClick={() => setAt(at - 1)}>
            <NextIcon />
          </button>
        )}
        {isLast ? (
          <MainButton en="Got it!" onClick={close} />
        ) : (
          <MainButton icon={<NextIcon />} en="Next" onClick={() => setAt(at + 1)}>
            {told && <Finger />}
          </MainButton>
        )}
      </div>
    </Page>
  )
}
