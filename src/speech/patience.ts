/** How long to wait for the child. */
export type Patience = {
  /** The mic closes if nobody has started to talk by then. */
  startMs: number
  /** The mic closes after this much quiet. */
  quietMs: number
  /** Someone who is already talking may go on until this. */
  longestMs: number
}

/** Enough for the youngest ones too. */
export const FOR_A_LINE: Patience = { startMs: 14_000, quietMs: 4_500, longestMs: 14_000 }

/** Less quiet than for a line, so Dada ji answers sooner. */
export const FOR_OWN_WORDS: Patience = { startMs: 14_000, quietMs: 1_000, longestMs: 16_000 }
