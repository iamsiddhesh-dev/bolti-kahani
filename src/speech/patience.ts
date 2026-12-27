import { useProgress } from '../progress'

/** How long to wait for the child. */
export type Patience = {
  /** The mic closes if nobody has started to talk by then. */
  startMs: number
  /** The mic closes after this much quiet. */
  quietMs: number
  /** Someone who is already talking may go on until this. */
  longestMs: number
}

const isLittle = () => useProgress.getState().age === 'little'

export const forALine = (): Patience =>
  isLittle()
    ? { startMs: 14_000, quietMs: 4_500, longestMs: 14_000 }
    : { startMs: 10_000, quietMs: 3_000, longestMs: 10_000 }

/** Less quiet than for a line, so Dada ji answers sooner. */
export const forOwnWords = (): Patience =>
  isLittle()
    ? { startMs: 14_000, quietMs: 1_600, longestMs: 16_000 }
    : { startMs: 10_000, quietMs: 1_000, longestMs: 16_000 }
