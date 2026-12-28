import { useEffect, useState, type ReactNode } from 'react'
import type { English } from '../languages'
import { NUMBERS, TRUST } from '../pages/helpWords'
import { narrated, type Words } from '../scenes/scene'
import { keepPlaying } from '../scenes/stop'
import { closeHelpline, openHelpline } from '../speech/helpline'
import { hasVoice, hush, say } from '../voices'
import './helpline.css'
import { CallIcon, PeopleIcon, PlayIcon, SpeakerIcon } from './icons'
import { MainButton, Panel, T } from './kit'

/** It stays until the story is over, so they find the numbers again. */
export const HelplineButton = () => (
  <button className="round helpline-button" aria-label="Phone numbers for help" onClick={openHelpline}>
    <CallIcon />
  </button>
)

/** Over a story that stands still, for a child in real trouble. It never talks by itself: somebody near them may listen. */
export function Helpline() {
  useEffect(() => closeHelpline, [])
  return (
    <div className="stop helpline" role="dialog" aria-modal="true" aria-label="Phone numbers for help">
      <Panel title="You are not alone.">
        <HelpSteps />
        <MainButton icon={<PlayIcon />} en="Keep playing" onClick={keepPlaying} />
      </Panel>
    </div>
  )
}

/** What a child can do, one thing on each card. A tap on a number opens the phone with it, and the phone asks before it calls. */
export function HelpSteps() {
  useEffect(() => hush, [])
  return (
    <ol className="help-steps">
      <Step {...TRUST} icon={<PeopleIcon />} />
      {NUMBERS.map(({ number, ...step }) => (
        <Step key={number} {...step} icon={<CallIcon />}>
          <a className="main call" href={`tel:${number}`} aria-label={`Call ${number}`}>
            <CallIcon />
            <strong>{number}</strong>
          </a>
        </Step>
      ))}
    </ol>
  )
}

type StepProps = { icon: ReactNode; title: English; what: English; voice: Words; children?: ReactNode }

function Step({ icon, title, what, voice, children }: StepProps) {
  const name = narrated(voice)
  const [canHear, setCanHear] = useState(false)
  useEffect(() => {
    let isHere = true
    void hasVoice(name).then((has) => isHere && setCanHear(has))
    return () => {
      isHere = false
    }
  }, [name])
  return (
    <li>
      <em>{icon}</em>
      <p>
        <T en={title} />
        <span><T en={what} /></span>
      </p>
      {/* No button that stays silent. Its place stays empty, so nothing moves under a finger. */}
      {canHear && (
        <button className="round" aria-label="Hear it" onClick={() => void say(name)}>
          <SpeakerIcon />
        </button>
      )}
      {children}
    </li>
  )
}
