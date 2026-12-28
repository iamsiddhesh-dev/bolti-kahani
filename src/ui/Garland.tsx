import { useEffect, useRef, useState } from 'react'
import { BudIcon, FlowerIcon } from './Flower'
import { flyFlower } from './petals'

type Props = { count: number; /** So many are flowers. The next one is a bud that is about to open. */ open: number; label: string }

/** Buds on a string that open one after the other: how far the story, the practice or the pages have gone. */
export function Garland({ count, open, label }: Props) {
  const row = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(open)

  useEffect(() => {
    if (open <= shown) return setShown(open)
    // The flower the child just opened flies up from the mic to its place on the string.
    return flyFlower(row.current?.querySelectorAll('i')[open - 1], () => setShown(open))
  }, [open, shown])

  /** The string hangs down in the middle. */
  const hangs = (i: number) => 14 * (1 - ((2 * i) / Math.max(count - 1, 1) - 1) ** 2)
  return (
    <div className="garland" ref={row} role="img" aria-label={label}>
      <svg viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden>
        <path d="M0,2 Q50,34 100,2" fill="none" stroke="#571a17" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i < shown ? 'is-open' : i === shown ? 'is-next' : ''} style={{ translate: `0 ${hangs(i)}px` }}>
          {i < shown ? <FlowerIcon /> : <BudIcon isNext={i === shown} />}
        </i>
      ))}
    </div>
  )
}
