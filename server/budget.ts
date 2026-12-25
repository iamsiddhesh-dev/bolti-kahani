const BYTES_PER_SECOND = 16_000 * 2 // 16-bit sound at 16 kHz
const DAY_MS = 24 * 60 * 60 * 1000

export type Budget = ReturnType<typeof dailyBudget>

/** Speech costs credits, so all visitors together get a fixed amount of it each day (UTC). */
export function dailyBudget(minutes: number, now = Date.now) {
  const bytesPerDay = minutes * 60 * BYTES_PER_SECOND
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
      return used >= bytesPerDay
    },
    spend(bytes: number) {
      startNewDay()
      used += bytes
    },
  }
}
