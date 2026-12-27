import { useEffect, useState, type CSSProperties } from 'react'

/** One string holds a week of flowers. */
export const WEEK = 7

export const RINGS = [
  { petals: 14, length: 40, width: 15, color: '#f07f13' },
  { petals: 12, length: 30, width: 14, color: '#ffa01f' },
  { petals: 9, length: 20, width: 12, color: '#ffc341' },
]
export const petal = (l: number, w: number) =>
  [
    `M0,0 C${-w * 0.9},${-l * 0.45} ${-w * 0.75},${-l * 1.02} ${-w * 0.28},${-l * 1.08}`,
    `L0,${-l * 0.98} L${w * 0.28},${-l * 1.08}`,
    `C${w * 0.75},${-l * 1.02} ${w * 0.9},${-l * 0.45} 0,0Z`,
  ].join(' ')

/** An open marigold, for inside an svg. */
export function Flower() {
  return (
    <g>
      {RINGS.map(({ petals, length, width, color }, ring) =>
        Array.from({ length: petals }, (_, i) => (
          <path
            key={`${ring}-${i}`}
            d={petal(length, width)}
            transform={`rotate(${(i / petals) * 360 + ring * 13})`}
            fill={color}
            stroke="rgba(110,30,20,.28)"
          />
        )),
      )}
      <circle r="9" fill="#e06a10" />
    </g>
  )
}

/** A marigold as a picture, 1em big. */
export const FlowerIcon = () => (
  <svg viewBox="-46 -46 92 92" width="1em" height="1em" aria-hidden>
    <Flower />
  </svg>
)

/** A day that is still to come. */
const Bud = ({ isNext }: { isNext?: boolean }) => (
  <g>
    {isNext && <circle r="21" className="next-ring" />}
    <g className={isNext ? 'next-bud' : ''}>
      <path
        d="M-9,2 C-10,-9 -4,-13 0,-14 C4,-13 10,-9 9,2 C8,10 -8,10 -9,2Z"
        fill={isNext ? '#ffb53a' : '#8fae52'}
        stroke="#3c6b34"
        strokeWidth="1.6"
      />
      <path d="M-9.5,1 C-6,-5 -3,-3 0,1 C3,-3 6,-5 9.5,1 C9,12 -9,12 -9.5,1Z" fill="#4f8a58" stroke="#2c5a37" strokeWidth="1.4" />
    </g>
  </g>
)

export const BudIcon = ({ isNext }: { isNext?: boolean }) => (
  <svg viewBox="-16 -17 32 32" width="1em" height="1em" aria-hidden>
    <Bud isNext={isNext} />
  </svg>
)

const Leaf = ({ x, y, tilt }: { x: number; y: number; tilt: number }) => (
  <path
    transform={`translate(${x} ${y}) rotate(${tilt})`}
    d="M0,0 C8,8 8,24 0,35 C-8,24 -8,8 0,0Z M0,3 V30"
    fill="#3f8a4d"
    stroke="#235c34"
    strokeWidth="1.5"
  />
)

/** Upright phones get one size. Wide screens get a longer string with more leaves, not bigger flowers. */
const NARROW = 390
const stringWidth = () => (innerWidth < innerHeight ? NARROW : Math.min(1000, innerWidth))

type Props = { flowers: number; isNextToday: boolean; landing?: boolean }

/** The garland of days over the door. Full weeks hang above it, thinner. Nothing is ever taken off. */
export function Toran({ flowers, isNextToday, landing }: Props) {
  const [wide, setWide] = useState(stringWidth)
  useEffect(() => {
    const measure = () => setWide(stringWidth())
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [])

  const isWide = wide > NARROW
  const sag = isWide ? 24 : 34
  const fullWeeks = Math.floor(Math.max(0, flowers - 1) / WEEK)
  const onThis = flowers - fullWeeks * WEEK
  const perDay = isWide ? 4 : 1
  const small = Math.round(wide / 14.4)
  const yAt = (x: number, depth = sag, top = 14) => top + depth * (1 - (2 * (x / wide) - 1) ** 2)
  const string = (depth: number, top: number) => `M-6,${top - 2} Q${wide / 2},${top + depth * 2} ${wide + 6},${top - 2}`

  return (
    <svg className="toran" viewBox={`0 0 ${wide} ${sag + 74}`} role="img" aria-label={`${flowers} flowers`}>
      {Array.from({ length: Math.min(fullWeeks, 2) }, (_, row) => (
        <g key={row}>
          <path d={string(sag * 0.45, 4 - row * 7)} fill="none" stroke="#571a17" strokeWidth="3" />
          {Array.from({ length: small }, (_, i) => {
            const x = (wide * (i + 0.5)) / small
            return (
              <g key={i} transform={`translate(${x} ${yAt(x, sag * 0.45, 4 - row * 7)}) scale(.17) rotate(${i * 23})`}>
                <Flower />
              </g>
            )
          })}
        </g>
      ))}
      <path d={string(sag, 14)} fill="none" stroke="#571a17" strokeWidth="3.4" />
      {Array.from({ length: WEEK * perDay + 1 }, (_, i) => {
        if (isWide && i % perDay === perDay / 2) return null // a flower or a bud hangs here
        const x = (wide * i) / (WEEK * perDay)
        return (
          <g key={i}>
            <Leaf x={x - 4} y={yAt(x)} tilt={14} />
            <Leaf x={x + 4} y={yAt(x)} tilt={-14} />
          </g>
        )
      })}
      {Array.from({ length: WEEK }, (_, i) => {
        const x = (wide * (i + 0.5)) / WEEK
        const at = `translate(${x} ${yAt(x) + 14})`
        if (i >= onThis) {
          return (
            <g key={i} transform={at}>
              <Bud isNext={isNextToday && i === onThis} />
            </g>
          )
        }
        const isNew = landing && i === onThis - 1
        const size = Math.min(0.546, wide / WEEK / 102)
        return (
          <g key={i} transform={`${at} scale(${size}) rotate(${isNew ? 0 : i * 31})`}>
            <g className={isNew ? 'landing' : ''} style={{ '--from': `${(wide / 2 - x) / size}px` } as CSSProperties}>
              <Flower />
            </g>
          </g>
        )
      })}
    </svg>
  )
}
