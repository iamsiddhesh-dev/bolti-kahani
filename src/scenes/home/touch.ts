import { bell } from '../../sound'
import { onScreen } from '../../stage/onScreen'

/** When they were tapped, in ms. */
export const tapped = { boy: -Infinity, sheep: -Infinity }

/** How far from the middle a finger still counts, in pixels. */
const BOY_PX = 62
const SHEEP_PX = 74

/** The boy looks at the child and nods. The sheep look up, and a small bell rings. */
export function touchVillage({ clientX, clientY }: { clientX: number; clientY: number }) {
  const isNear = (spot: { x: number; y: number } | undefined, px: number) =>
    spot !== undefined && Math.hypot(spot.x - clientX, spot.y - clientY) < px
  if (isNear(onScreen.boy, BOY_PX)) {
    tapped.boy = performance.now()
  } else if (onScreen.sheep.some((each) => isNear(each, SHEEP_PX))) {
    tapped.sheep = performance.now()
    bell(1180, 0.1)
    bell(1420, 0.06, 0.16)
  }
}
