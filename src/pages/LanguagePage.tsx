import { useEffect, useState, type CSSProperties } from 'react'
import { LANGUAGES, type Language } from '../languages'
import { useProgress } from '../progress'
import { narrated } from '../scenes/scene'
import { CREAM_KITE, Kite, KiteString, MARIGOLD_KITE, PINK_KITE, RED_KITE, TEAL_KITE, YELLOW_KITE, type KitePattern } from '../ui/Kite'
import { Finger, T } from '../ui/kit'
import { hush, say } from '../voices'
import { inRows, inTwoRows } from './kiteSpots'
import './language.css'
import { pickLanguage } from './open'
import { ask, nameVoice } from './welcomeWords'

const COLORS = [TEAL_KITE, RED_KITE, CREAM_KITE, YELLOW_KITE, PINK_KITE]
const PAINTED: KitePattern[] = ['sides', 'corners', 'moon', 'band', 'frame']

/** A kite glows at least this long while its name is said. */
const NAME_MS = 850
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** One kite for each language. Ours comes first: the guess, or the one picked before. */
export function LanguagePage() {
  const [languages] = useState(() => {
    const { language } = useProgress.getState()
    const isMine = ({ code }: { code: Language }) => code === language
    return [...LANGUAGES.filter(isMine), ...LANGUAGES.filter((each) => !isMine(each))]
  })
  const [picked, setPicked] = useState<Language>()
  /** Whose name is said now. After the last one a finger shows the first. */
  const [told, setTold] = useState(-1)

  useEffect(() => {
    if (picked) return
    let isOver = false
    void (async () => {
      await Promise.all([say(narrated(ask)), wait(1100)])
      for (const [i, { code }] of languages.entries()) {
        if (isOver) return
        setTold(i)
        await Promise.all([say(nameVoice(code)), wait(NAME_MS)])
      }
      if (!isOver) setTold(languages.length)
    })()
    return () => {
      isOver = true
    }
  }, [languages, picked])

  function pick(language: Language) {
    if (picked) return
    hush()
    setPicked(language)
    void pickLanguage(language)
  }

  const rows = inRows(languages.length)
  const twoRows = inTwoRows(languages.length)
  return (
    <>
      {!picked && <KiteString to=".kite.is-first" />}
      <section className={`language ${picked ? 'is-picked' : ''}`}>
        <h1 className="ask"><T en={ask.en} /></h1>
        <div
          className="kites"
          style={{ '--rows': rows.at(-1)!.y + 1, '--wide': Math.ceil(languages.length / 2) } as CSSProperties}
        >
          {languages.map(({ code, letter, name }, i) => {
            const colors = i ? COLORS[(i * 2) % COLORS.length] : MARIGOLD_KITE
            const state = `${i ? '' : 'is-first'} ${i === told ? 'is-told' : ''} ${code === picked ? 'is-mine' : ''}`
            const place = { '--i': i, '--x': rows[i].x, '--y': rows[i].y, '--wide-x': twoRows[i].x, '--wide-y': twoRows[i].y }
            return (
              <button
                key={code}
                className={`kite ${state}`}
                style={{ ...place, color: colors.ink } as CSSProperties}
                onClick={() => pick(code)}
              >
                <Kite colors={colors} pattern={i ? PAINTED[i % PAINTED.length] : 'sun'} />
                <strong lang={code}>{letter}</strong>
                <span lang={code}>{name}</span>
              </button>
            )
          })}
          {!picked && told === languages.length && <Finger after={0} />}
        </div>
      </section>
    </>
  )
}
