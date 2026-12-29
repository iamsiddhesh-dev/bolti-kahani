import { useLayoutEffect, useRef, useState } from 'react'
import { BudIcon, FlowerIcon } from './Flower'
import { flyFlower } from './petals'

type Props = { count: number; /** So many are flowers. The next one is a bud that is about to open. */ open: number; label: string }

/** Buds on a string that open one after the other: how far the story, the practice or the pages have gone. */
export function Garland({ count, open, label }: Props) {
  const row = useRef<HTMLDivElement>(null)
  /** So many flowers are in their place. A new one is still on its way. */
  const [landed, setLanded] = useState(open)

  // The flower the child just opened comes from the mic. It must be there before the page is painted, or it would be seen in its
  // place first. `landed` must not start this again: the flower still opens after it has landed.
  useLayoutEffect(() => {
    if (open <= landed) return setLanded(open)
    return flyFlower(row.current!.querySelectorAll('i')[open - 1], () => setLanded(open))
  }, [open])

  /** The string hangs down in the middle. */
  const hangs = (i: number) => 14 * (1 - ((2 * i) / Math.max(count - 1, 1) - 1) ** 2)
  return (
    <div className="garland" ref={row} role="img" aria-label={label}>
      <svg viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden>
        <path d="M0,2 Q50,34 100,2" fill="none" stroke="#571a17" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i < landed ? 'is-open' : i === landed ? 'is-next' : ''} style={{ translate: `0 ${hangs(i)}px` }}>
          {i >= landed && <span className="bud"><BudIcon isNext={i === landed} /></span>}
          {/* The next one is drawn already, so a slow phone has less to do in the moment it leaves. */}
          {(i < open || i === landed) && <span className="flower" hidden={i >= open}><FlowerIcon /></span>}
        </i>
      ))}
    </div>
  )
}
