import { useState } from 'react'
import { StillFlower } from '../ui/Flower'
import { Kite, MARIGOLD_KITE } from '../ui/Kite'
import { Finger, Logo } from '../ui/kit'
import { openGame } from './open'
import './open.css'

/** The very first screen, seen once: one big kite to tap. */
export function OpenPage() {
  const [flying, setFlying] = useState(false)
  function open() {
    if (flying) return
    setFlying(true)
    void openGame()
  }
  return (
    <section className={`open ${flying ? 'is-flying' : ''}`}>
      <Logo />
      <button className="enter" aria-label="Start" onClick={open}>
        <Kite colors={MARIGOLD_KITE} pattern="sun" />
        <StillFlower />
        {!flying && <Finger after={600} />}
      </button>
    </section>
  )
}
