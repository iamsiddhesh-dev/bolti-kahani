import type { CSSProperties } from 'react'
import { BudIcon, FlowerIcon, WEEK } from './Flower'

/** Where the flowers hang, on a drawing 300 wide and 110 high. */
const SPOTS = [[184, 28], [163, 45], [142, 59], [122, 77], [96, 83], [70, 87], [43, 93]]

type Props = { flowers: number; isNextToday: boolean; landing: boolean }

/**
 * The tail of the big kite: a flower for each day of this week. A full tail starts again, the count goes on.
 * Every flower is a small layer of its own, so nothing is painted again when it swings.
 */
export function Tail({ flowers, isNextToday, landing }: Props) {
  const onThis = flowers ? ((flowers - 1) % WEEK) + 1 : 0
  const open = isNextToday && onThis === WEEK ? 0 : onThis
  return (
    <div className="tail" role="img" aria-label={`${flowers} flowers`}>
      <svg viewBox="0 0 300 110" aria-hidden>
        <path d="M190,-8 C190,34 146,34 136,62 C126,88 76,72 26,98" fill="none" stroke="#571a17" strokeWidth="3" />
      </svg>
      {SPOTS.map(([x, y], i) => {
        const isOpen = i < open
        const isNext = isNextToday && i === open
        const isNew = landing && i === open - 1
        return (
          <i
            key={i}
            className={isNew ? 'landing' : isNext ? 'next' : ''}
            style={{ left: `${x / 3}%`, top: `${y / 1.1}%`, '--i': i } as CSSProperties}
          >
            {isOpen ? <FlowerIcon /> : <BudIcon isNext={isNext} />}
          </i>
        )
      })}
    </div>
  )
}
