/** Where a kite is, counted in kites from the left and in rows from the top. */
export type Spot = { x: number; y: number }

/** Upright phones: rows of three and two, so the kites fit into each other. The first one is at the top, in the middle. */
export function inRows(count: number): Spot[] {
  const spots: Spot[] = []
  for (let y = 0; spots.length < count; y++) {
    const left = count - spots.length
    const three = left === 1 ? [1] : left === 2 ? [0, 2] : [0, 1, 2]
    const row = y % 2 ? [0.5, 1.5] : y ? three : [1, 0, 2]
    spots.push(...row.slice(0, left).map((x) => ({ x, y })))
  }
  return spots
}

/** Wide screens: two rows. */
export function inTwoRows(count: number): Spot[] {
  const above = Math.ceil(count / 2)
  return Array.from({ length: count }, (_, i) => (i < above ? { x: i, y: 0 } : { x: i - above + 0.5, y: 1 }))
}
