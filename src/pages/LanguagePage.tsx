import { useEffect, useState, type CSSProperties } from 'react'
import { LANGUAGES, translate, type Language } from '../languages'
import { useProgress } from '../progress'
import { narrated } from '../scenes/scene'
import { Hand } from '../ui/Hand'
import { Kite, KiteString } from '../ui/Kite'
import { CREAM_KITE, MARIGOLD_KITE, PINK_KITE, RED_KITE, TEAL_KITE, YELLOW_KITE } from '../ui/kiteColors'
import { T } from '../ui/kit'
import { hush, say } from '../voices'
import { inRows, inTwoRows } from './kiteSpots'
import './language.css'
import { pickLanguage } from './open'
import { ask, nameVoice } from './welcomeWords'

const COLORS = [
  MARIGOLD_KITE, TEAL_KITE, PINK_KITE, RED_KITE, YELLOW_KITE, CREAM_KITE, PINK_KITE, TEAL_KITE, YELLOW_KITE, RED_KITE,
]

/** A kite glows at least this long while its name is said. */
const NAME_MS = 850
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** One kite for each language, always in the same places. Ours is a little bigger: the guess, or the one picked before. */
export function LanguagePage() {
  const [mine] = useState(() => useProgress.getState().language)
  const [picked, setPicked] = useState<Language>()
  /** Whose name is said now. After the last one a hand shows ours. */
  const [told, setTold] = useState(-1)

  useEffect(() => {
    if (picked) return
    let isOver = false
    void (async () => {
      await Promise.all([say(narrated(ask)), wait(1100)])
      for (const [i, { code }] of LANGUAGES.entries()) {
        if (isOver) return
        setTold(i)
        await Promise.all([say(nameVoice(code)), wait(NAME_MS)])
      }
      if (!isOver) setTold(LANGUAGES.length)
    })()
    return () => {
      isOver = true
    }
  }, [picked])

  function pick(language: Language) {
    if (picked) return
    hush()
    setPicked(language)
    void pickLanguage(language)
  }

  const rows = inRows(LANGUAGES.length)
  const twoRows = inTwoRows(LANGUAGES.length)
  const placeOf = (i: number) =>
    ({ '--i': i, '--x': rows[i].x, '--y': rows[i].y, '--wide-x': twoRows[i].x, '--wide-y': twoRows[i].y }) as CSSProperties
  return (
    <>
      {!picked && <KiteString to=".kite.is-first" />}
      {/* Nobody sees it. The browser gets the letters of the new language now, and not when the kite of Home comes. */}
      {picked && <p aria-hidden><T en="Today’s practice" /></p>}
      <section className={`language ${told > 0 ? 'has-landed' : ''} ${picked ? 'is-picked' : ''}`}>
        {/* It keeps its language. New words would make it jump while it flies off. */}
        <h1 className="sign"><b className="t" lang={mine}>{translate(ask.en, mine)}</b></h1>
        <div className="kites">
          {LANGUAGES.map(({ code, letter, name }, i) => {
            const colors = COLORS[i % COLORS.length]
            const state = `${code === mine ? 'is-first' : ''} ${i === told ? 'is-told' : ''} ${code === picked ? 'is-mine' : ''}`
            return (
              <button
                key={code}
                className={`kite ${state}`}
                style={{ ...placeOf(i), color: colors.ink }}
                onClick={() => pick(code)}
              >
                <Kite colors={colors} />
                <strong lang={code}>{letter}</strong>
                <b lang={code}>{name}</b>
              </button>
            )
          })}
          {!picked && told === LANGUAGES.length && (
            <span className="kite-hand" style={placeOf(LANGUAGES.findIndex(({ code }) => code === mine))}><Hand /></span>
          )}
        </div>
      </section>
    </>
  )
}
