import { useEffect, useState } from 'react'
import { LANGUAGES, type English } from '../languages'
import { dayName, garlandOf, garlandToday, useProgress } from '../progress'
import { useGame } from '../store'
import { sceneLeft } from '../story'
import { FLOWER_LANDS_MS } from '../ui/air/engine'
import { BudIcon, DoneIcon, FlowerIcon } from '../ui/Flower'
import { AgainIcon, HelpIcon, KitesIcon, MicIcon, SettingsIcon } from '../ui/icons'
import { Logo, Panel, T } from '../ui/kit'
import { petalsFall } from '../ui/petals'
import './home.css'
import { MIC_QUESTION } from './homeWords'
import { openPage, startAgain } from './open'
import { canPractise } from './practiceLines'

const NAV = [
  { page: 'stories', icon: <KitesIcon />, en: 'All stories' },
  { page: 'flowers', icon: <FlowerIcon />, en: 'My flowers' },
  { page: 'howto', icon: <HelpIcon />, en: 'How to play' },
  { page: 'settings', icon: <SettingsIcon />, en: 'Settings' },
] as const

/** What there is to say about the flowers. */
const NEWS: Partial<Record<ReturnType<typeof garlandToday>, English>> = {
  falling: 'Play today, or your flowers will fall!',
  fallen: 'Your flowers fell. Let’s grow new ones!',
}

/** Everything around the kites. The kites themselves are in Air.tsx, because they fly on into the story. */
export function HomePage() {
  const { ready, blooming, goodbye, asking, starting, leaving } = useGame()
  const progress = useProgress()
  const { days, language, practised } = progress
  const flowers = garlandOf(days).length
  const today = garlandToday(days)
  const news = !blooming && !goodbye ? NEWS[today] : undefined
  const canStartAgain = ready && !blooming && !goodbye && !starting && sceneLeft(progress)

  // The number changes when the flower lands, not before.
  const [landed, setLanded] = useState(!blooming)
  useEffect(() => {
    if (!blooming) return setLanded(true)
    setLanded(false)
    const timer = setTimeout(() => setLanded(true), FLOWER_LANDS_MS)
    return () => clearTimeout(timer)
  }, [blooming])
  const count = landed ? flowers : flowers - 1

  useEffect(() => {
    if (today === 'fallen') petalsFall()
  }, [today])

  return (
    <section className={`home ${leaving ? 'is-leaving' : ''}`}>
      <Logo />
      {count > 0 && (
        <button className="days" onClick={() => openPage('flowers')}>
          <strong key={count} className={blooming ? 'is-new' : ''}>{count}</strong>
          <T en={count === 1 ? 'day' : 'days'} />
        </button>
      )}
      <button className="round" aria-label="Change the language" onClick={() => openPage('language')}>
        <b lang={language}>{LANGUAGES.find(({ code }) => code === language)?.letter}</b>
      </button>
      {canStartAgain && (
        <button className="again" onClick={() => void startAgain()}>
          <span className="round"><AgainIcon /></span>
          <T en="Start again" />
        </button>
      )}
      {asking ? (
        <Panel className="mic-ask">
          <em><MicIcon /></em>
          <T en={MIC_QUESTION.en} />
        </Panel>
      ) : (
        <>
          {canPractise(progress) && (
            <button className={`paper today ${news ? 'has-news' : ''}`} disabled={starting} onClick={() => openPage('practice')}>
              {practised === dayName() ? <DoneIcon /> : <BudIcon isNext />}
              <span>
                <T en="Today’s practice" />
                {news && <small><T en={news} /></small>}
              </span>
            </button>
          )}
          <nav className="nav">
            {NAV.map(({ page, icon, en }) => (
              <button key={page} onClick={() => openPage(page)}>
                <span className="round">{icon}</span>
                <T en={en} />
              </button>
            ))}
          </nav>
        </>
      )}
    </section>
  )
}
