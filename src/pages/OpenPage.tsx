import { useEffect, useState } from 'react'
import { LANGUAGES } from '../languages'
import { useLanguage } from '../progress'
import { useFitOnKite } from '../ui/air/KiteName'
import { FlowerIcon } from '../ui/Flower'
import { Hand } from '../ui/Hand'
import { Kite } from '../ui/Kite'
import { MARIGOLD_KITE } from '../ui/kiteColors'
import { PlayIcon } from '../ui/icons'
import { Logo, T } from '../ui/kit'
import { burst, middleOf } from '../ui/petals'
import { openGame } from './open'
import './open.css'

/** The very first screen, seen once: one big kite to tap. No browser lets it speak before that tap, so the words are there to read. */
export function OpenPage() {
  const [flying, setFlying] = useState(false)
  const language = useLanguage() // nobody has picked one yet, so this is our guess, and the English stands below it
  const words = useFitOnKite(language)
  // The letters of the next page. Without them the browser looks for others in nine scripts, just when the kites fly in.
  useEffect(() => {
    const names = LANGUAGES.map(({ letter, name }) => letter + name).join('')
    void document.fonts.load("800 1em 'Kite Names'", names).catch(() => {}) // they come later then
  }, [])
  function open(kite: Element) {
    if (flying) return
    burst(middleOf(kite), 18, 1.5)
    setFlying(true)
    void openGame()
  }
  return (
    <section className={`open ${flying ? 'is-flying' : ''}`}>
      <Logo />
      <button className="enter" onClick={(tap) => open(tap.currentTarget)}>
        <Kite colors={MARIGOLD_KITE} />
        <span className="enter-flower"><FlowerIcon /></span>
        <span ref={words} className="enter-words">
          <T en="Tap to start" />
          {language !== 'en' && <b lang="en">Tap to start</b>}
        </span>
        <span className="enter-go">
          <PlayIcon />
          {!flying && <Hand />}
        </span>
      </button>
    </section>
  )
}
