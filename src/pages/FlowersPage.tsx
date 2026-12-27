import { useState, type CSSProperties } from 'react'
import type { English } from '../languages'
import { dayName, garlandOf, garlandToday, longestGarland, useLanguage, useProgress } from '../progress'
import { SCENES, storyOf, type Screen } from '../scenes'
import { lineVoice, type Line } from '../scenes/scene'
import { wakeSound } from '../sound'
import { STORY } from '../story'
import { NextIcon, PlayIcon, ShareIcon, SpeakerIcon } from '../ui/icons'
import { Both, Finger, MainButton, Page, Panel, RowButton, T } from '../ui/kit'
import { BudIcon, Flower, FlowerIcon } from '../ui/Flower'
import { say } from '../voices'
import './flowers.css'
import { openPage } from './open'

/** The child's own page: the count, every day they played, and every line they can say. */
export function FlowersPage() {
  const { days, said } = useProgress()
  const hasFlowers = garlandOf(days).length > 0
  return (
    <Page name="flowers" title="My flowers">
      <div className="side">
        {days.length > 0 ? <Numbers /> : <FirstFlower />}
        {said.length > 0 && <Said />}
      </div>
      <div className="side">
        <Month />
        {hasFlowers && (
          <MainButton icon={<ShareIcon />} en="Share my flowers" onClick={() => openPage('card')} />
        )}
      </div>
    </Page>
  )
}

const StringIcon = () => (
  <svg viewBox="-68 -23 136 46" width="2.6em" height="0.88em" aria-hidden>
    <path d="M-68,-12 Q0,14 68,-12" fill="none" stroke="#571a17" strokeWidth="4" />
    {[-44, 0, 44].map((x) => (
      <g key={x} transform={`translate(${x} ${x ? -3 : 1}) scale(.46) rotate(${x})`}>
        <Flower />
      </g>
    ))}
  </svg>
)

const KIND_WORDS: Record<ReturnType<typeof garlandToday>, English> = {
  none: 'Finish a story, and a flower opens!',
  fallen: 'Your flowers fell. Let’s grow new ones!',
  falling: 'Play today, or your flowers will fall!',
  waiting: 'Today’s flower is waiting for you!',
  done: 'Today’s flower is open!',
}

function Numbers() {
  const { days, stories } = useProgress()
  const flowers = garlandOf(days).length
  const finished = Object.values(stories).reduce((sum, times) => sum + times, 0)
  return (
    <Panel>
      <ul className="numbers">
        <li>
          <FlowerIcon />
          <strong>{flowers}</strong>
          <T en={flowers === 1 ? 'day' : 'days'} />
        </li>
        <li>
          <StringIcon />
          <strong>{longestGarland(days)}</strong>
          <T en="longest" />
        </li>
        <li>
          <img src={STORY.picture} alt="" />
          <strong>{finished}</strong>
          <T en={finished === 1 ? 'story' : 'stories'} />
        </li>
      </ul>
      <p className="kind"><T en={KIND_WORDS[garlandToday(days)]} /></p>
    </Panel>
  )
}

function FirstFlower() {
  return (
    <>
      <Panel>
        <p className="becomes">
          <BudIcon isNext />
          <NextIcon />
          <FlowerIcon />
        </p>
        <p className="kind"><T en={KIND_WORDS.none} /></p>
      </Panel>
      <MainButton icon={<PlayIcon />} en="Play today’s story" onClick={() => openPage('home')}>
        <Finger />
      </MainButton>
    </>
  )
}

/** With our own digits everywhere, because the days below have them too. */
const monthName = (language: string, month: Date) =>
  new Intl.DateTimeFormat(`${language}-IN-u-nu-latn`, { month: 'long', year: 'numeric' }).format(month)

const MONDAY = Date.UTC(2026, 11, 28)
const weekLetters = (language: string) =>
  Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(`${language}-IN`, { weekday: 'narrow', timeZone: 'UTC' }).format(MONDAY + i * 86_400_000),
  )

function Month() {
  const language = useLanguage()
  const days = useProgress((progress) => progress.days)
  const garland = garlandOf(days)
  const [monthsAgo, setMonthsAgo] = useState(0)
  const now = new Date()
  const today = dayName(now)
  const first = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1)
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const hasEarlier = days.length > 0 && days[0] < dayName(first)
  return (
    <Panel className="month">
      <header>
        <button aria-label="Earlier month" disabled={!hasEarlier} onClick={() => setMonthsAgo(monthsAgo + 1)}>
          <NextIcon />
        </button>
        <h2><b lang={language}>{monthName(language, first)}</b></h2>
        <button aria-label="Later month" disabled={monthsAgo === 0} onClick={() => setMonthsAgo(monthsAgo - 1)}>
          <NextIcon />
        </button>
      </header>
      <div className="week" aria-hidden>
        {weekLetters(language).map((letter, i) => <b key={i} lang={language}>{letter}</b>)}
      </div>
      <ol className="week">
        {Array.from({ length }, (_, i) => {
          const day = dayName(new Date(first.getFullYear(), first.getMonth(), i + 1))
          const isPlayed = garland.includes(day)
          const isFallen = !isPlayed && days.includes(day)
          const isNext = day === today && !isPlayed
          return (
            <li
              key={day}
              className={isPlayed ? 'played' : isFallen ? 'fallen' : isNext ? 'next' : ''}
              // Weeks start on Monday, and getDay() starts on Sunday.
              style={{ gridColumnStart: i ? undefined : ((first.getDay() + 6) % 7) + 1, '--i': i } as CSSProperties}
            >
              {isPlayed && <FlowerIcon />}
              {isNext && <BudIcon isNext />}
              <span>{i + 1}</span>
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}

/** The lines of all scenes. A function, because the scenes and the pages import each other. */
const allLines = () => (Object.keys(SCENES) as Screen[]).flatMap((name) => storyOf(name)?.line ?? [])

function Said() {
  const said = useProgress((progress) => progress.said)
  const [playing, setPlaying] = useState<Line>()
  const lines = allLines()
  const known = lines.filter((line) => said.includes(line.en))
  const left = lines.length - known.length

  async function hear(line: Line) {
    setPlaying(line)
    await wakeSound()
    await say(lineVoice(line))
    setPlaying((now) => (now === line ? undefined : now))
  }

  return (
    <Panel className="said" title="I can say">
      <ul>
        {known.map((line) => (
          <li key={line.en} className={line === playing ? 'is-playing' : ''}>
            <RowButton icon={<SpeakerIcon />} onClick={() => void hear(line)}>
              <Both en={line.en} />
            </RowButton>
          </li>
        ))}
      </ul>
      {left > 0 && (
        <p className="left" role="img" aria-label={`${left} more to say`}>
          {Array.from({ length: left }, (_, i) => <BudIcon key={i} />)}
        </p>
      )}
    </Panel>
  )
}
