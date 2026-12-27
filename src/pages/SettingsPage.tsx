import { useEffect, useState, type ReactNode } from 'react'
import type { English } from '../languages'
import { narrated } from '../scenes/scene'
import { wakeSound } from '../sound'
import { stopTryMic, tryMic, type MicAnswer } from '../speech/tryMic'
import type { Mic } from '../store'
import { HelpIcon, MicIcon, SpeakerIcon } from '../ui/icons'
import { AgeChoice, LanguageChoice, Page, Panel, RowButton, T, VoiceChoice } from '../ui/kit'
import { Marigold } from '../ui/Marigold'
import { hush, say } from '../voices'
import { openPage } from './open'
import './settings.css'
import { hello } from './welcomeWords'

export function SettingsPage() {
  return (
    <Page name="settings" title="Settings">
      <div className="column">
        <Language />
        <Panel title="Which voice do you like?">
          <VoiceChoice onPick={sayHello} />
        </Panel>
        <Panel title="Your age">
          <AgeChoice />
        </Panel>
      </div>
      <div className="column">
        <TryMic />
        <ForParents />
      </div>
    </Page>
  )
}

async function sayHello() {
  stopTryMic() // or it would hear this voice
  await wakeSound()
  void say(narrated(hello))
}

function Language() {
  return (
    <Panel title="Language">
      <LanguageChoice onPick={sayHello} />
      <p className="note">
        <T en="Listen in your language. Speak in English!" />
      </p>
    </Panel>
  )
}

type Check = 'idle' | 'opening' | 'open' | 'hearing' | Exclude<MicAnswer, 'stopped'>

const CHECKS: Record<Check, { mic: Mic; en: English }> = {
  idle: { mic: 'together', en: 'Tap the flower' },
  opening: { mic: 'ready', en: 'Get ready…' },
  open: { mic: 'speak', en: 'Say “Hello!”' },
  hearing: { mic: 'hearing', en: 'I can hear you' },
  works: { mic: 'done', en: 'Your mic works!' },
  quiet: { mic: 'missed', en: 'I heard nothing. Come closer.' },
  blocked: { mic: 'missed', en: 'The mic is off' },
}

const ALLOW_MIC: English[] = [
  'Tap the sign next to the web address.',
  'Turn the microphone on.',
  'Open this page again.',
]

function TryMic() {
  const [check, setCheck] = useState<Check>('idle')
  const { mic, en } = CHECKS[check]
  const isBusy = check === 'opening' || check === 'open' || check === 'hearing'
  useEffect(() => stopTryMic, [])

  async function start() {
    if (isBusy) return
    hush()
    setCheck('opening')
    const answer = await tryMic({ onOpen: () => setCheck('open'), onVoice: () => setCheck('hearing') })
    setCheck(answer === 'stopped' ? 'idle' : answer)
  }

  return (
    <Panel title="Try the mic">
      <button className={`mic is-${mic}`} onClick={start}>
        <Marigold mic={mic} />
        <span className="mic-text" key={check} role="status">
          <T en={en} />
        </span>
      </button>
      {check === 'blocked' && (
        <ol className="steps">
          {ALLOW_MIC.map((step) => (
            <li key={step}><T en={step} /></li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

const HOW_THEY_LEARN: English[] = [
  'The child acts in a story and speaks whole sentences.',
  'If they get stuck, we help, then say it with them. Nobody tells them they made a mistake.',
  'About five minutes a day is enough.',
]

// All of this must stay true to server/relay.ts, server/villager.ts and progress.ts.
const ABOUT_THE_VOICE: English[] = [
  'The child’s voice is sent only when it is their turn to speak. The flower shows when.',
  'A company called Sarvam turns it into words and makes the answers. We keep neither the voice nor the words.',
  'We ask for no name and no login. The age and the flowers are saved only in this browser.',
]

function ForParents() {
  return (
    <Panel title="For parents">
      <Answer icon={<SpeakerIcon />} en="How children learn here" lines={HOW_THEY_LEARN} />
      <Answer icon={<MicIcon />} en="What happens to the voice" lines={ABOUT_THE_VOICE} />
      <RowButton icon={<HelpIcon />} onClick={() => openPage('howto')}>
        <T en="How to play" />
      </RowButton>
    </Panel>
  )
}

function Answer({ icon, en, lines }: { icon: ReactNode; en: English; lines: English[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <RowButton icon={icon} open={open} onClick={() => setOpen(!open)}>
        <T en={en} />
      </RowButton>
      {open && (
        <div className="answer">
          {lines.map((line) => (
            <p key={line}><T en={line} /></p>
          ))}
        </div>
      )}
    </>
  )
}
