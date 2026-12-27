import { useEffect, useState } from 'react'
import { LANGUAGES, type English } from '../languages'
import { garlandOf, garlandToday, useProgress } from '../progress'
import { useGame } from '../store'
import { STORIES, storyFor } from '../story'
import { FlowerIcon } from '../ui/Flower'
import { HelpIcon, MicIcon, PlayIcon, SettingsIcon } from '../ui/icons'
import { Kite, KiteString, MARIGOLD_KITE } from '../ui/Kite'
import { Finger, Logo, T } from '../ui/kit'
import { rainPetals } from '../ui/petals'
import { Tail } from '../ui/Tail'
import './home.css'
import { FLOWER_OPENED, MIC_QUESTION, TOMORROW } from './homeWords'
import { LANDS_AFTER_MS, openPage, play } from './open'

const NAV = [
  { page: 'flowers', icon: <FlowerIcon />, en: 'My flowers' },
  { page: 'howto', icon: <HelpIcon />, en: 'How to play' },
  { page: 'settings', icon: <SettingsIcon />, en: 'Settings' },
] as const

/** What the boy says about the flowers, when there is something to say. */
const NEWS: Partial<Record<ReturnType<typeof garlandToday>, English>> = {
  falling: 'Play today, or your flowers will fall!',
  fallen: 'Your flowers fell. Let’s grow new ones!',
}

/** Today: the boy flies the story as a kite, with a flower on its tail for every day. */
export function HomePage() {
  const { ready, blooming, asking, leaving } = useGame()
  const progress = useProgress()
  const { days, language } = progress
  const story = STORIES[storyFor(progress)]
  const [starting, setStarting] = useState(false)
  const flowers = garlandOf(days).length
  const today = garlandToday(days)
  const isDone = today === 'done'
  const news = NEWS[today]

  // The number changes when the flower lands, not before.
  const [landed, setLanded] = useState(!blooming)
  useEffect(() => {
    if (!blooming) return setLanded(true)
    const timer = setTimeout(() => {
      setLanded(true)
      rainPetals()
    }, LANDS_AFTER_MS)
    return () => clearTimeout(timer)
  }, [blooming])
  const count = landed ? flowers : flowers - 1

  function start() {
    setStarting(true)
    void play()
  }

  const name = !ready ? 'Opening…' : !isDone ? story.en : blooming ? FLOWER_OPENED.en : TOMORROW.en
  return (
    <>
      {!leaving && <KiteString to=".big-kite" />}
      <section className={`today ${isDone ? 'is-done' : ''} ${leaving ? 'is-leaving' : ''}`}>
        <div className="today-top">
          <Logo />
          {count > 0 && (
            <button className="days" onClick={() => openPage('flowers')}>
              <strong key={count} className={blooming ? 'bump' : ''}>{count}</strong>
              <T en={count === 1 ? 'day' : 'days'} />
            </button>
          )}
        </div>
        <button className="round mine" aria-label="Change the language" onClick={() => openPage('language')}>
          <strong lang={language}>{LANGUAGES.find(({ code }) => code === language)?.letter}</strong>
        </button>
        <Tail flowers={flowers} isNextToday={!isDone} landing={blooming} />
        <button className="big-kite" disabled={!ready || starting || blooming} onClick={start}>
          <Kite colors={MARIGOLD_KITE} pattern="sun" />
          <img src={story.picture} alt="" />
          <span className="big-go"><PlayIcon /></span>
          <span className="big-name"><T en={landed ? name : TOMORROW.en} /></span>
          {ready && !isDone && !starting && <Finger after={1500} />}
        </button>
        {news && !asking && <p className="bubble"><T en={news} /></p>}
        {asking && (
          <p className="mic-ask">
            <em><MicIcon /></em>
            <T en={MIC_QUESTION.en} />
          </p>
        )}
        <nav className="nav" hidden={asking}>
          {NAV.map(({ page, icon, en }) => (
            <button key={page} onClick={() => openPage(page)}>
              <em>{icon}</em>
              <T en={en} />
            </button>
          ))}
        </nav>
      </section>
    </>
  )
}
