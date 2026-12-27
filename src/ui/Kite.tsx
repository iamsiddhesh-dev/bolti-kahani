import { useEffect, useRef, type ReactNode } from 'react'
import { onScreen } from '../stage/onScreen'

/** Four folds of paper, lightest at the top right, and the colour of the words on it. */
export type KiteColors = { left: string; low: string; light: string; shade: string; ink: string }

export const MARIGOLD_KITE: KiteColors = { left: '#ffa01f', low: '#f07f13', light: '#ffc341', shade: '#e06a10', ink: '#571a17' }
export const PINK_KITE: KiteColors = { left: '#e2407c', low: '#c92f68', light: '#f0709c', shade: '#b32558', ink: '#fff4dd' }
export const TEAL_KITE: KiteColors = { left: '#1ba39c', low: '#148a84', light: '#46bdb6', shade: '#0f736e', ink: '#fff4dd' }
export const CREAM_KITE: KiteColors = { left: '#fff3df', low: '#f6e2bb', light: '#fffaf0', shade: '#ecd3a2', ink: '#7d2a1f' }
export const RED_KITE: KiteColors = { left: '#d93a2b', low: '#bd2d20', light: '#e96252', shade: '#a3251a', ink: '#fff4dd' }
export const YELLOW_KITE: KiteColors = { left: '#f7cf2e', low: '#e9b81c', light: '#ffe070', shade: '#d9a512', ink: '#571a17' }

/** What is painted on the paper. */
const PATTERNS = {
  sun: ({ light, shade }) => (
    <>
      <path d="M0,-50 L16,-34 L0,-18 L-16,-34Z" fill={shade} opacity=".55" />
      <path d="M-50,0 L-34,-16 L-34,16Z M50,0 L34,-16 L34,16Z M0,50 L-14,36 H14Z" fill={light} opacity=".8" />
    </>
  ),
  sides: ({ light }) => <path d="M-50,0 L-38,-12 L12,38 L0,50Z M50,0 L38,-12 L-12,38 L0,50Z" fill={light} opacity=".55" />,
  corners: ({ ink }) => (
    <path d="M0,-50 L18,-32 L0,-14 L-18,-32Z M-50,0 L-36,-14 L-36,14Z M50,0 L36,-14 L36,14Z" fill={ink} opacity=".28" />
  ),
  moon: ({ light, ink }) => (
    <>
      <circle r="33" fill={light} opacity=".4" />
      <circle r="33" fill="none" stroke={ink} strokeWidth="1.5" opacity=".35" />
    </>
  ),
  band: ({ light }) => <path d="M-25,-25 L25,25 L14,36 L-36,-14Z" fill={light} opacity=".5" />,
  frame: ({ ink }) => (
    <path
      d="M0,-50 L50,0 L38,0 L0,-38 L-38,0 L-50,0Z M0,50 L50,0 L38,0 L0,38 L-38,0 L-50,0Z"
      fill={ink}
      opacity=".22"
    />
  ),
} satisfies Record<string, (colors: KiteColors) => ReactNode>
export type KitePattern = keyof typeof PATTERNS

/** A paper kite with two bamboo sticks and a fringe. The paper is 100 wide in a box of 104. */
export function Kite({ colors, pattern }: { colors: KiteColors; pattern: KitePattern }) {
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
      {PATTERNS[pattern](colors)}
      <path d="M-49,0 Q0,-44 49,0 M0,-49 V49" fill="none" stroke="#571a17" strokeWidth="2.6" opacity=".4" />
      <path d="M-49,0 Q0,-44 49,0 M0,-49 V49" fill="none" stroke="#e9c67a" strokeWidth="1.1" opacity=".75" />
      <path d="M0,-46 L46,0 L0,46 L-46,0Z" fill="none" stroke="#fff" opacity=".32" />
      <path d="M0,-50 L50,0 L0,50 L-50,0Z" fill="none" stroke="#571a17" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  )
}

const LOOK_EVERY_MS = 300

/** From the middle of a kite to the boy's hand, with a slow wave of wind in it. `to` finds the kite on the page. */
export function KiteString({ to }: { to: string }) {
  const line = useRef<SVGPathElement>(null)
  useEffect(() => {
    let request = 0
    let isOdd = false
    let lookedAt = -Infinity
    let kite: { x: number; y: number } | undefined
    const draw = (now: number) => {
      request = requestAnimationFrame(draw)
      isOdd = !isOdd
      if (isOdd) return // every second frame is enough for a string
      // The kite sways round its own middle, so its place is only looked up now and then.
      if (now - lookedAt > LOOK_EVERY_MS) {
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
