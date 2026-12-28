import { useEffect, useRef } from 'react'
import { voice } from '../speech/voice'
import type { Mic } from '../store'

const RINGS = [
  { petals: 14, length: 40, width: 15, color: 'var(--petal-outer)' },
  { petals: 12, length: 30, width: 14, color: 'var(--petal-middle)' },
  { petals: 9, length: 20, width: 12, color: 'var(--petal-inner)' },
]
const PETALS = RINGS.flatMap((ring, ringIndex) =>
  Array.from({ length: ring.petals }, (_, i) => ({
    ...ring,
    i,
    ringIndex,
    angle: (i / ring.petals) * 360 + ringIndex * 13,
  })),
)

/** How open the flower is in each state. */
const OPEN: Record<Mic, number> = { off: 0.55, next: 0.55, ready: 0.46, speak: 1, hearing: 0.92, missed: 0.62, blocked: 0.62, together: 0.8, done: 1.12 }

function petalPath(length: number, width: number) {
  const [w, l] = [width, length]
  return [
    `M0,0 C${-w * 0.9},${-l * 0.45} ${-w * 0.75},${-l * 1.02} ${-w * 0.28},${-l * 1.08}`,
    `L0,${-l * 0.98} L${w * 0.28},${-l * 1.08}`,
    `C${w * 0.75},${-l * 1.02} ${w * 0.9},${-l * 0.45} 0,0Z`,
  ].join(' ')
}

/** Shut bud: wait. Open flower: speak. Petals follow the voice. Drooping petals: not heard. */
export function Marigold({ mic }: { mic: Mic }) {
  const petals = useRef<(SVGPathElement | null)[]>([])
  const open = useRef(OPEN[mic])

  useEffect(() => {
    let request = 0
    let before = performance.now()
    const micIsOpen = mic === 'speak' || mic === 'hearing'

    const draw = (time: number) => {
      const dt = Math.min(0.05, (time - before) / 1000)
      before = time
      const now = time / 1000
      open.current += (OPEN[mic] - open.current) * (1 - Math.exp(-dt * (mic === 'speak' ? 11 : 7)))
      const breath = mic === 'speak' ? Math.sin(now * 5) * 0.045 : mic === 'ready' ? Math.sin(now * 7) * 0.05 : 0
      const loudness = micIsOpen ? voice.level : 0

      PETALS.forEach(({ angle, i, ringIndex }, index) => {
        const flutter = loudness * (0.32 + 0.3 * Math.sin(i * 2.1 + now * 17 + ringIndex))
        const length = Math.max(0.12, open.current + breath + flutter)
        const droop = mic === 'missed' || mic === 'blocked' ? Math.sin((angle * Math.PI) / 180) * 16 : 0
        petals.current[index]?.setAttribute(
          'transform',
          `rotate(${angle + droop}) scale(${0.72 + 0.28 * length} ${length})`,
        )
      })
      request = requestAnimationFrame(draw)
    }
    request = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(request)
  }, [mic])

  return (
    <svg className={`marigold is-${mic}`} width={116} height={116} viewBox="-60 -60 120 120" aria-hidden>
      <circle className="halo" r="56" />
      <circle className="halo two" r="56" />
      <circle className="count" r="54" pathLength="1" />
      {PETALS.map(({ angle, length, width, color }, index) => (
        <path
          key={index}
          ref={(path) => void (petals.current[index] = path)}
          transform={`rotate(${angle}) scale(.8)`}
          d={petalPath(length, width)}
          fill={color}
          stroke="rgba(110, 30, 20, .28)"
          strokeWidth="1"
        />
      ))}
      <circle r="17" className="core" />
      {mic === 'done' ? <Tick /> : <MicIcon />}
    </svg>
  )
}

const Tick = () => (
  <path
    d="M-7,0 L-2,6 L8,-6"
    fill="none"
    stroke="#fff"
    strokeWidth="4.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />
)

const MicIcon = () => (
  <g fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round">
    <rect x="-4" y="-11" width="8" height="13" rx="4" fill="#fff" stroke="none" />
    <path d="M-8,-2 a8,8 0 0 0 16,0 M0,6.5 V10.5" />
  </g>
)
