import { useState, type ReactNode } from 'react'
import type { English } from '../languages'
import { PRODUCT_NAME } from '../product'
import { narrated, type Words } from '../scenes/scene'
import { wakeSound } from '../sound'
import { NextIcon } from '../ui/icons'
import { AgeChoice, Finger, LanguageChoice, MainButton, Panel, T, VoiceChoice } from '../ui/kit'
import { say } from '../voices'
import { openPage } from './open'
import './welcome.css'
import { hello, howOld } from './welcomeWords'

function speak(words: Words) {
  void wakeSound()
  void say(narrated(words))
}

/** The front door, seen once: which language, which voice, how old, and then how to play. */
export function WelcomePage() {
  const [step, setStep] = useState<'language' | 'voice' | 'age'>('language')
  if (step === 'language') {
    return (
      <Step
        title="Which language do you speak at home?"
        choice={<LanguageChoice onPick={() => speak(hello)} />}
        onNext={() => {
          void wakeSound() // the next voice must not wait for it
          setStep('voice')
        }}
      />
    )
  }
  if (step === 'voice') {
    return (
      <Step
        title="Which voice do you like?"
        choice={<VoiceChoice onPick={() => speak(hello)} />}
        onBack={() => setStep('language')}
        onNext={() => {
          setStep('age')
          speak(howOld)
        }}
      />
    )
  }
  return (
    <Step
      title={howOld.en}
      choice={<AgeChoice />}
      note="Your age only sets how much help you get."
      onBack={() => setStep('voice')}
      onNext={() => {
        void wakeSound() // the next page talks
        openPage('howto')
      }}
    />
  )
}

type StepProps = { title: English; choice: ReactNode; note?: English; onBack?: () => void; onNext: () => void }

function Step({ title, choice, note, onBack, onNext }: StepProps) {
  return (
    <section className="home welcome">
      <div className="welcome-top">
        <h1 className="logo" lang="en">{PRODUCT_NAME}</h1>
        <p className="motto">
          <T en="Speak English inside a story" />
        </p>
      </div>
      <div className="welcome-foot" key={title}>
        <Panel title={title}>
          {choice}
          {note && (
            <p className="note">
              <T en={note} />
            </p>
          )}
        </Panel>
        <div className="foot">
          {onBack && (
            <button className="round is-back" aria-label="Go back" onClick={onBack}>
              <NextIcon />
            </button>
          )}
          <MainButton icon={<NextIcon />} en="Next" onClick={onNext}>
            <Finger />
          </MainButton>
        </div>
      </div>
    </section>
  )
}
