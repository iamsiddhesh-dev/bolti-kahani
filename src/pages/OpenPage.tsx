import { useState } from 'react'
import { Hand } from '../ui/Hand'
import { Kite } from '../ui/Kite'
import { MARIGOLD_KITE } from '../ui/kiteColors'
import { Logo } from '../ui/kit'
import { MicFlower } from '../ui/MicFlower'
import { burst, middleOf } from '../ui/petals'
import { openGame } from './open'
import './open.css'

/** The very first screen, seen once: one big kite to tap. */
export function OpenPage() {
  const [flying, setFlying] = useState(false)
  function open(kite: Element) {
    if (flying) return
    burst(middleOf(kite), 18, 1.5)
    setFlying(true)
    void openGame()
  }
  return (
    <section className={`open ${flying ? 'is-flying' : ''}`}>
      <Logo />
      <button className="enter" aria-label="Start" onClick={(tap) => open(tap.currentTarget)}>
        <Kite colors={MARIGOLD_KITE} pattern="sun" />
        <MicFlower mic="together" />
        {!flying && <Hand />}
      </button>
    </section>
  )
}
