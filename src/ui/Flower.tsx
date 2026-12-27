/** One tail holds a week of flowers. */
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

/** The mic flower while nobody listens. It is painted once, so it costs nothing. */
export const StillFlower = () => (
  <svg className="still-flower" viewBox="-60 -60 120 120" aria-hidden>
    <g transform="scale(1.24)">
      <Flower />
    </g>
    <circle r="18" fill="#7d2a1f" stroke="#571a17" strokeWidth="1.5" />
    <g fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round">
      <rect x="-4" y="-11" width="8" height="13" rx="4" fill="#fff" stroke="none" />
      <path d="M-8,-2 a8,8 0 0 0 16,0 M0,6.5 V10.5" />
    </g>
  </svg>
)

/** A day that is still to come. Today's is yellow. */
export const BudIcon = ({ isNext }: { isNext?: boolean }) => (
  <svg viewBox="-16 -17 32 32" width="1em" height="1em" aria-hidden>
    <path
      d="M-9,2 C-10,-9 -4,-13 0,-14 C4,-13 10,-9 9,2 C8,10 -8,10 -9,2Z"
      fill={isNext ? '#ffb53a' : '#8fae52'}
      stroke="#3c6b34"
      strokeWidth="1.6"
    />
    <path d="M-9.5,1 C-6,-5 -3,-3 0,1 C3,-3 6,-5 9.5,1 C9,12 -9,12 -9.5,1Z" fill="#4f8a58" stroke="#2c5a37" strokeWidth="1.4" />
  </svg>
)
