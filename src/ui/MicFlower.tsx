import { useEffect, useRef, type CSSProperties } from 'react'
import { voice } from '../speech/voice'
import type { Mic } from '../store'
import { MIC, petal, RINGS } from './Flower'

/** The petals of the soft ring behind the flower. */
const RING = Array.from({ length: 16 }, (_, i) => i)
/** The colours of the flower come from its state, in styles.css. */
const COLORS = ['var(--outer)', 'var(--middle)', 'var(--inner)']
const VOICE_EVERY_MS = 90
const BOX = `${-MIC.half} ${-MIC.half} ${MIC.half * 2} ${MIC.half * 2}`

/** All of these look like 'missed'. Only their words are different. */
const NOT_HEARD: readonly Mic[] = ['missed', 'blocked', 'offline', 'resting']
export const looksLike = (mic: Mic) => (NOT_HEARD.includes(mic) ? 'missed' : mic)

/**
 * The flower that shows the mic. It has the same size and the same place everywhere, and only its colours and the ring
 * behind it change. Grey: listen. The ring opens petal by petal: get ready. Open: speak. Then the ring moves with the voice.
 */
export function MicFlower({ mic }: { mic: Mic }) {
  const ring = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (mic !== 'speak' && mic !== 'hearing') return
    const follow = setInterval(() => ring.current?.style.setProperty('--voice', voice.level.toFixed(2)), VOICE_EVERY_MS)
    return () => clearInterval(follow)
  }, [mic])

  return (
    <span className={`mic is-${looksLike(mic)}`} aria-hidden>
      <svg ref={ring} className="mic-ring" viewBox={BOX}>
        {RING.map((i) => (
          <g key={i} style={{ '--i': i } as CSSProperties}>
            <path
              transform={`rotate(${(i / RING.length) * 360})`}
              d="M0,-43 C-13,-49 -12,-64 0,-66 C12,-64 13,-49 0,-43Z"
              fill={i % 2 ? '#ffd98a' : '#ffbe4d'}
              stroke="#c9731a"
              strokeOpacity=".45"
            />
          </g>
        ))}
      </svg>
      <svg className="mic-flower" viewBox={BOX}>
        <g transform={`scale(${MIC.scale})`}>
          {RINGS.map(({ petals, length, width }, at) =>
            Array.from({ length: petals }, (_, i) => (
              <path
                key={`${at}-${i}`}
                d={petal(length, width)}
                transform={`rotate(${(i / petals) * 360 + at * 13})`}
                fill={COLORS[at]}
                stroke="rgba(110,30,20,.28)"
              />
            )),
          )}
        </g>
        <circle className="mic-core" r="19" />
        <g className="mic-sign" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round">
          <rect x="-4" y="-11" width="8" height="13" rx="4" fill="#fff" stroke="none" />
          <path d="M-8,-2 a8,8 0 0 0 16,0 M0,6.5 V10.5" />
        </g>
        <path
          className="mic-tick"
          d="M-7,0 L-2,6 L8,-6"
          fill="none"
          stroke="#fff"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}
