import { useEffect, useRef } from 'react'
import { onScreen } from '../stage/onScreen'
import type { KiteColors } from './kiteColors'

/** The one kite of the game: paper with two bamboo sticks and a fringe. Only the colours change. The paper is 100 wide in a box of 104. */
export function Kite({ colors }: { colors: KiteColors }) {
  const { left, low, light, shade } = colors
  return (
    <svg className="paper-kite" viewBox="-52 -52 104 118" aria-hidden>
      <path
        d="M0,46 L-12,63 L-7,61 L-4,65 L0,62 L4,65 L7,61 L12,63Z"
        fill={low}
        stroke="#571a17"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M0,48 L-4.5,61 M0,48 L4.5,61" stroke="#571a17" strokeWidth=".9" opacity=".6" />
      <path d="M0,-50 L0,0 L-50,0Z" fill={left} />
      <path d="M0,-50 L50,0 L0,0Z" fill={light} />
      <path d="M-50,0 L0,0 L0,50Z" fill={low} />
      <path d="M50,0 L0,50 L0,0Z" fill={shade} />
      <path d="M0,-50 L16,-34 L0,-18 L-16,-34Z" fill={shade} opacity=".55" />
      <path d="M-50,0 L-34,-16 L-34,16Z M50,0 L34,-16 L34,16Z M0,50 L-14,36 H14Z" fill={light} opacity=".8" />
      <path d="M-49,0 Q0,-44 49,0 M0,-49 V49" fill="none" stroke="#571a17" strokeWidth="2.6" opacity=".4" />
      <path d="M-49,0 Q0,-44 49,0 M0,-49 V49" fill="none" stroke="#e9c67a" strokeWidth="1.1" opacity=".75" />
      <path d="M0,-46 L46,0 L0,46 L-46,0Z" fill="none" stroke="#fff" opacity=".32" />
      <path d="M0,-50 L50,0 L0,50 L-50,0Z" fill="none" stroke="#571a17" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  )
}

const LOOK_EVERY_MS = 300
const FLIES_IN_MS = 1500

/** From the middle of a kite to the boy's hand, with a slow wave of wind in it. `to` finds the kite on the page. */
export function KiteString({ to }: { to: string }) {
  const line = useRef<SVGPathElement>(null)
  useEffect(() => {
    let request = 0
    let isOdd = false
    let lookedAt = -Infinity
    const startedAt = performance.now()
    let kite: { x: number; y: number } | undefined
    const draw = (now: number) => {
      request = requestAnimationFrame(draw)
      isOdd = !isOdd
      if (isOdd) return // every second frame is enough for a string
      // The kite flies in first. After that it sways round its own middle, so its place is only looked up now and then.
      if (now - startedAt < FLIES_IN_MS || now - lookedAt > LOOK_EVERY_MS) {
        lookedAt = now
        const box = document.querySelector(to)?.getBoundingClientRect()
        kite = box && { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      }
      const { hand } = onScreen
      if (!kite || !hand) return
      const wind = Math.sin(now / 900) * 9
      const bendX = kite.x + (hand.x - kite.x) * 0.25 + wind
      const bendY = kite.y + (hand.y - kite.y) * 0.72 + wind * 0.4
      line.current?.setAttribute('d', `M${kite.x},${kite.y} Q${bendX},${bendY} ${hand.x},${hand.y}`)
    }
    request = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(request)
  }, [to])
  return (
    <svg className="string" aria-hidden>
      <path ref={line} />
    </svg>
  )
}
