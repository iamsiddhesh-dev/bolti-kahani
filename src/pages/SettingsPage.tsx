import { useEffect, useState, type ReactNode } from 'react'
import { LANGUAGES, type English } from '../languages'
import { useLanguage } from '../progress'
import { narrated } from '../scenes/scene'
import { wakeSound } from '../sound'
import { stopTryMic, tryMic, type MicAnswer } from '../speech/tryMic'
import type { Mic } from '../store'
import { HelpSteps } from '../ui/Helpline'
import { CallIcon, HelpIcon, MicIcon, SpeakerIcon } from '../ui/icons'
import { Kite } from '../ui/Kite'
import { MARIGOLD_KITE } from '../ui/kiteColors'
import { MicSteps, Page, Panel, RowButton, T, VoiceChoice } from '../ui/kit'
import { looksLike, MicFlower } from '../ui/MicFlower'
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

/** The picked language as a small kite. It opens the page with all of them. */
function Language() {
  const language = useLanguage()
  const mine = LANGUAGES.find(({ code }) => code === language)!
  return (
    <Panel className="my-language" title="Language">
      <button className="row" onClick={() => openPage('language')}>
        <span className="small-kite">
          <Kite colors={MARIGOLD_KITE} pattern="sun" />
          <strong lang={language}>{mine.letter}</strong>
        </span>
        <b className="t" lang={language}>{mine.name}</b>
      </button>
      <p className="note">
        <T en="Listen in your language. Speak in English!" />
      </p>
    </Panel>
  )
}

type Check = 'idle' | 'opening' | 'open' | 'hearing' | Exclude<MicAnswer, 'stopped'>

const CHECKS: Record<Check, { mic: Mic; en: English }> = {
  idle: { mic: 'together', en: 'Please tap the flower' },
  opening: { mic: 'ready', en: 'Get ready…' },
  open: { mic: 'speak', en: 'Say “Hello!”' },
  hearing: { mic: 'hearing', en: 'I can hear you' },
  works: { mic: 'done', en: 'Your mic works!' },
  quiet: { mic: 'missed', en: 'I heard nothing. Please come closer.' },
  blocked: { mic: 'missed', en: 'The mic is off' },
}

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
      <button className={`turn try-mic is-${looksLike(mic)}`} onClick={start}>
        <MicFlower mic={mic} />
        <span className="turn-label" role="status"><T key={check} en={en} /></span>
      </button>
      {check === 'blocked' && <MicSteps />}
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
  'We ask for no name and no login. The language and the flowers are saved only in this browser.',
]

function ForParents() {
  return (
    <Panel title="For parents">
      <Answer icon={<SpeakerIcon />} en="How children learn here">{inLines(HOW_THEY_LEARN)}</Answer>
      <Answer icon={<MicIcon />} en="What happens to the voice">{inLines(ABOUT_THE_VOICE)}</Answer>
      <Answer icon={<CallIcon />} en="Phone numbers for help"><HelpSteps /></Answer>
      <RowButton icon={<HelpIcon />} onClick={() => openPage('howto')}>
        <T en="How to play" />
      </RowButton>
    </Panel>
  )
}

const inLines = (lines: English[]) => (
  <div className="answer">
    {lines.map((line) => (
      <p key={line}><T en={line} /></p>
    ))}
  </div>
)

function Answer({ icon, en, children }: { icon: ReactNode; en: English; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <RowButton icon={icon} open={open} onClick={() => setOpen(!open)}>
        <T en={en} />
      </RowButton>
      {open && children}
    </>
  )
}
