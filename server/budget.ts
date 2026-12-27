const BYTES_PER_SECOND = 16_000 * 2 // 16-bit sound at 16 kHz
const DAY_MS = 24 * 60 * 60 * 1000

/** One internet address gets at most this part of a day. A whole school can share one address, so it is a big part. */
const MOST_FOR_ONE = 3 / 4

export type Budget = ReturnType<typeof dailyLimit>

/** Sarvam costs credits, so all visitors together get a fixed amount each day (UTC). One visitor can't use all of it. */
export function dailyLimit(perDay: number, now = Date.now) {
  let day = 0
  let used = 0
  const usedBy = new Map<string, number>()

  const startNewDay = () => {
    const today = Math.floor(now() / DAY_MS)
    if (today === day) return
    day = today
    used = 0
    usedBy.clear()
  }
  return {
    isSpent(visitor?: string) {
      startNewDay()
      return used >= perDay || (visitor !== undefined && (usedBy.get(visitor) ?? 0) >= perDay * MOST_FOR_ONE)
    },
    spend(amount: number, visitor?: string) {
      startNewDay()
      used += amount
      if (visitor !== undefined) usedBy.set(visitor, (usedBy.get(visitor) ?? 0) + amount)
    },
  }
}

const MINUTE_MS = 60 * 1000

/** Each visitor may do `atOnce` things right away, and gets `perMinute` more each minute. */
export function speedLimit(atOnce: number, perMinute: number, now = Date.now) {
  const visitors = new Map<string, { left: number; at: number }>()
  let cleanedAt = now()

  const leftFor = ({ left, at }: { left: number; at: number }) => Math.min(atOnce, left + ((now() - at) / MINUTE_MS) * perMinute)
  const forgetOldOnes = () => {
    if (now() - cleanedAt < MINUTE_MS) return
    cleanedAt = now()
    for (const [visitor, one] of visitors) if (leftFor(one) >= atOnce) visitors.delete(visitor)
  }
  /** False if this visitor is too fast. */
  return (visitor: string | undefined) => {
    if (visitor === undefined) return true
    forgetOldOnes()
    const left = leftFor(visitors.get(visitor) ?? { left: atOnce, at: now() })
    visitors.set(visitor, { left: left < 1 ? left : left - 1, at: now() })
    return left >= 1
  }
}

/** Speech is counted in bytes of sound. */
export const secondsOf = (bytes: number) => bytes / BYTES_PER_SECOND

export const dailyBudget = (minutes: number, now = Date.now) => dailyLimit(minutes * 60 * BYTES_PER_SECOND, now)
