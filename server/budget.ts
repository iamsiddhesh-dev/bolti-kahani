const BYTES_PER_SECOND = 16_000 * 2 // 16-bit sound at 16 kHz
const DAY_MS = 24 * 60 * 60 * 1000

export type Budget = ReturnType<typeof dailyLimit>

/** Sarvam costs credits, so all visitors together get a fixed amount each day (UTC). */
export function dailyLimit(perDay: number, now = Date.now) {
  let day = 0
  let used = 0

  const startNewDay = () => {
    const today = Math.floor(now() / DAY_MS)
    if (today === day) return
    day = today
    used = 0
  }
  return {
    isSpent() {
      startNewDay()
      return used >= perDay
    },
    spend(amount: number) {
      startNewDay()
      used += amount
    },
  }
}

/** Speech is counted in bytes of sound. */
export const dailyBudget = (minutes: number, now = Date.now) => dailyLimit(minutes * 60 * BYTES_PER_SECOND, now)
