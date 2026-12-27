import { useEffect, useState } from 'react'
import type { English } from '../languages'
import { garlandOf, garlandToday, useProgress } from '../progress'
import { PRODUCT_NAME } from '../product'
import { useGame } from '../store'
import { STORY } from '../story'
import { Caption } from '../ui/Caption'
import { HelpIcon, PlayIcon, SettingsIcon } from '../ui/icons'
import { Finger, T } from '../ui/kit'
import { FlowerIcon, Toran } from '../ui/Toran'
import './home.css'
import { FLOWER_OPENED, TOMORROW } from './homeWords'
import { LANDS_AFTER_MS, openPage, startStory } from './open'

const NAV = [
  { page: 'flowers', icon: <FlowerIcon />, en: 'My flowers' },
  { page: 'howto', icon: <HelpIcon />, en: 'How to play' },
  { page: 'settings', icon: <SettingsIcon />, en: 'Settings' },
] as const

/** What the boy says about the garland, when there is something to say. */
const NEWS: Partial<Record<ReturnType<typeof garlandToday>, English>> = {
  falling: 'Play today, or your flowers will fall!',
  fallen: 'Your flowers fell. Let’s grow new ones!',
}

/** Today: the garland, the count of days, and one big button. */
export function HomePage() {
  const { ready, blooming } = useGame()
  const days = useProgress((progress) => progress.days)
  const [starting, setStarting] = useState(false)
  const flowers = garlandOf(days).length
  const today = garlandToday(days)
  const isDone = today === 'done'
  const news = NEWS[today]

  // The number changes when the flower lands, not before.
  const [landed, setLanded] = useState(!blooming)
  useEffect(() => {
    if (!blooming) return setLanded(true)
    const timer = setTimeout(() => setLanded(true), LANDS_AFTER_MS)
    return () => clearTimeout(timer)
  }, [blooming])
  const count = landed ? flowers : flowers - 1

  function start() {
    setStarting(true)
    void startStory()
  }

  return (
    <section className={`today ${blooming ? 'is-blooming' : ''}`}>
      <Toran flowers={flowers} isNextToday={!isDone} landing={blooming} />
      <div className="today-top">
        <h1 className="logo" lang="en">{PRODUCT_NAME}</h1>
        {count > 0 ? (
          <button className="days" onClick={() => openPage('flowers')}>
            <strong key={count} className={blooming ? 'bump' : ''}>{count}</strong>
            <T en={count === 1 ? 'day' : 'days'} />
          </button>
        ) : (
          <p className="motto"><T en="Speak English inside a story" /></p>
        )}
      </div>
      {blooming && landed && <Caption {...FLOWER_OPENED} />}
      {news && <p className="bubble"><T en={news} /></p>}
      <div className="today-foot">
        {isDone && <p className="bye"><T en={TOMORROW.en} /></p>}
        <button className={`big-play ${isDone ? 'is-again' : ''}`} disabled={!ready || starting} onClick={start}>
          <img src={STORY.picture} alt="" />
          <span className="big-go"><PlayIcon /></span>
          <span className="big-name">
            <T en={ready ? STORY.en : 'Opening…'} />
          </span>
          {ready && !isDone && <Finger />}
        </button>
        <nav className="nav">
          {NAV.map(({ page, icon, en }) => (
            <button key={page} onClick={() => openPage(page)}>
              <em>{icon}</em>
              <T en={en} />
            </button>
          ))}
        </nav>
      </div>
    </section>
  )
}
