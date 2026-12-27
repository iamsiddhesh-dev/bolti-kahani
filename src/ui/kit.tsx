import { useEffect, useState, type ReactNode } from 'react'
import { LANGUAGES, translate, type English } from '../languages'
import { openPage } from '../pages/open'
import { AGES, useLanguage, useProgress } from '../progress'
import { CloseIcon, HomeIcon, MoonIcon, SunIcon } from './icons'

/** A text in the picked language. All words of the game go through this, or through Both. */
export function T({ en }: { en: English }) {
  const language = useLanguage()
  return <b className="t" lang={language}>{translate(en, language)}</b>
}

/** Something the child says: the English, and under it what it means. */
export function Both({ en, children = en }: { en: English; children?: ReactNode }) {
  const language = useLanguage()
  return (
    <span className="both">
      <b lang="en">{children}</b>
      {language !== 'en' && <i lang={language}>{translate(en, language)}</i>}
    </span>
  )
}

type PageProps = {
  name: string
  title: English
  /** For a page that is only a stop on the way: a cross in the corner, in place of the home button. */
  onClose?: () => void
  children: ReactNode
}

/** A page over the village: the home button where the story has it, a sign with the name, then panels. */
export function Page({ name, title, onClose, children }: PageProps) {
  return (
    <section className={`page is-${name}`}>
      <header className="page-top">
        {onClose ? (
          <button className="round is-close" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        ) : (
          <button className="round" aria-label="Go to first screen" onClick={() => openPage('home')}>
            <HomeIcon />
          </button>
        )}
        <h1 className="sign">
          <T en={title} />
        </h1>
      </header>
      <div className="page-body">{children}</div>
    </section>
  )
}

/** A lime wall with the painted edge, like the card in the story. */
export function Panel({ title, className = '', children }: { title?: English; className?: string; children?: ReactNode }) {
  return (
    <div className={`panel ${className}`}>
      {title && (
        <h2>
          <T en={title} />
        </h2>
      )}
      {children}
    </div>
  )
}

/** The one main button of a page. */
export function MainButton({ icon, onClick, disabled, children, en }: {
  en: English
  icon?: ReactNode
  onClick: () => void
  disabled?: boolean
  children?: ReactNode
}) {
  return (
    <button
      className="play main"
      disabled={disabled}
      // A fast second tap would press the button of the next page too.
      onClick={({ detail }) => detail < 2 && onClick()}
    >
      {icon}
      <T en={en} />
      {children}
    </button>
  )
}

/** A line of a panel that can be tapped, with a picture on the left. */
export function RowButton({ icon, onClick, open, children }: {
  icon: ReactNode
  onClick: () => void
  open?: boolean
  children: ReactNode
}) {
  return (
    <button className="row" onClick={onClick} aria-expanded={open}>
      <em>{icon}</em>
      {children}
    </button>
  )
}

/** What they listen in. A letter to see, a name to read, and a voice to hear. */
export function LanguageChoice({ onPick }: { onPick: () => void }) {
  const picked = useLanguage()
  return (
    <div className="choices" role="radiogroup" aria-label="Language">
      {LANGUAGES.map(({ code, letter, name }) => (
        <button
          key={code}
          role="radio"
          aria-checked={code === picked}
          className="choice"
          onClick={() => {
            useProgress.setState({ language: code })
            onPick()
          }}
        >
          <strong lang={code}>{letter}</strong>
          <span lang={code}>{name}</span>
        </button>
      ))}
    </div>
  )
}

const NARRATORS = [
  { narrator: 'calm', icon: <MoonIcon />, en: 'Calm' },
  { narrator: 'playful', icon: <SunIcon />, en: 'Playful' },
] as const

/** Whose voice tells the story. A tap lets them hear it. */
export function VoiceChoice({ onPick }: { onPick: () => void }) {
  const picked = useProgress((progress) => progress.narrator)
  return (
    <div className="choices is-voices" role="radiogroup" aria-label="Voice">
      {NARRATORS.map(({ narrator, icon, en }) => (
        <button
          key={narrator}
          role="radio"
          aria-checked={narrator === picked}
          className="choice"
          onClick={() => {
            useProgress.setState({ narrator })
            onPick()
          }}
        >
          <strong>{icon}</strong>
          <T en={en} />
        </button>
      ))}
    </div>
  )
}

export function AgeChoice() {
  const picked = useProgress((progress) => progress.age)
  return (
    <div className="choices is-ages" role="radiogroup" aria-label="Age">
      {AGES.map(({ age, years }) => (
        <button
          key={age}
          role="radio"
          aria-checked={age === picked}
          className="choice"
          onClick={() => useProgress.setState({ age })}
        >
          <strong>{years}</strong>
        </button>
      ))}
    </div>
  )
}

/** A finger that taps, for a child who stops and waits. Put it inside the main button. */
export function Finger({ after = 5000 }: { after?: number }) {
  const [isIdle, setIsIdle] = useState(false)
  useEffect(() => {
    let timer = 0
    const again = () => {
      setIsIdle(false)
      clearTimeout(timer)
      timer = window.setTimeout(() => setIsIdle(true), after)
    }
    again()
    addEventListener('pointerdown', again)
    return () => {
      clearTimeout(timer)
      removeEventListener('pointerdown', again)
    }
  }, [after])
  if (!isIdle) return null
  return (
    <svg className="finger" viewBox="0 0 60 70" width="62" height="72" aria-hidden>
      <circle className="tap" cx="21" cy="14" r="12" />
      <path
        d="M16,14 a5.5,5.5 0 0 1 11,0 V34 l14,3.5 c6,1.5 8,5 7,11 l-2,12 c-.6,3.4-2.6,5-6,5 H26 c-3,0-5-1.2-6.8-3.6 L7.5,46 c-2-3 .6-7 4.4-5.6 L16,43Z"
        fill="#fff4dd"
        stroke="#571a17"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}
