import type { ReactNode } from 'react'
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
  /** For a page that is only a stop on the way: a cross in place of the home button. */
  onClose?: () => void
  children: ReactNode
}

/** A page over the village: the home button where the story has it, a sign with the name, then panels. */
export function Page({ name, title, onClose, children }: PageProps) {
  return (
    <section className={`page is-${name}`}>
      <header className="page-top">
        <button
          className="round"
          aria-label={onClose ? 'Close' : 'Go to first screen'}
          onClick={() => (onClose ? onClose() : openPage('home'))}
        >
          {onClose ? <CloseIcon /> : <HomeIcon />}
        </button>
        <h1 className="sign">
          <T en={title} />
        </h1>
      </header>
      <div className="page-body">{children}</div>
    </section>
  )
}

/** A sheet of kite paper on a bamboo stick. Every word of the game that is not on a button stands on one. */
export function Panel({ title, className = '', children }: { title?: English; className?: string; children?: ReactNode }) {
  return (
    <div className={`paper ${className}`}>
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
      className="main"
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
