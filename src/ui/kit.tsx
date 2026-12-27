import { useEffect, useState, type ReactNode } from 'react'
import { translate, type English } from '../languages'
import { openPage } from '../pages/open'
import { PRODUCT_NAME } from '../product'
import { useLanguage, useProgress } from '../progress'
import { CloseIcon, HomeIcon, MoonIcon, SunIcon } from './icons'

/** A text in the picked language. All words of the game go through this, or through Both. */
export function T({ en }: { en: English }) {
  const language = useLanguage()
  return <b className="t" lang={language}>{translate(en, language)}</b>
}

/** The name of the game, in big letters. */
export const Logo = () => <h1 className="logo" lang="en">{PRODUCT_NAME}</h1>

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

/** A sheet of kite paper, hung from a bamboo stick. */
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

const NARRATORS = [
  { narrator: 'calm', icon: <MoonIcon />, en: 'Calm' },
  { narrator: 'playful', icon: <SunIcon />, en: 'Playful' },
] as const

/** Whose voice tells the story. A tap lets them hear it. */
export function VoiceChoice({ onPick }: { onPick: () => void }) {
  const picked = useProgress((progress) => progress.narrator)
  return (
    <div className="choices" role="radiogroup" aria-label="Voice">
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

const ALLOW_MIC: English[] = [
  'Tap the sign next to the web address.',
  'Turn the microphone on.',
  'Open this page again.',
]

/** What to do when the browser may not use the mic. */
export const MicSteps = () => (
  <ol className="steps">
    {ALLOW_MIC.map((step) => (
      <li key={step}><T en={step} /></li>
    ))}
  </ol>
)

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
