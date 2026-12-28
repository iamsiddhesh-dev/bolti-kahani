import { Kite } from './Kite'
import { PINK_KITE, TEAL_KITE, YELLOW_KITE } from './kiteColors'
import type { PageName } from '../pages/names'
import './sky.css'

const FAR_AWAY = [PINK_KITE, TEAL_KITE, YELLOW_KITE]

/**
 * Between the village and the page: the glow of the sun, kites of other children, and the wind.
 * Everything that moves costs a slow phone about one frame a second, so the far kites are one layer.
 */
export function Sky({ page }: { page: PageName }) {
  return (
    <div className={`sky ${page === 'open' ? 'is-evening' : page === 'practice' ? 'is-low' : ''}`} aria-hidden>
      <div className="glow" />
      <div className="far">
        {FAR_AWAY.map((colors) => (
          <span key={colors.left}><Kite colors={colors} pattern="sides" /></span>
        ))}
      </div>
      <svg className="wind" viewBox="0 0 160 40">
        <path
          d="M4,24 C40,8 70,30 104,20 C132,12 136,-2 122,4 C114,9 124,18 136,13"
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}
