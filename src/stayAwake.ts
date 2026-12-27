import { storyOf } from './scenes'
import { useGame } from './store'

const isInStory = () => storyOf(useGame.getState().screen) !== undefined

/**
 * A child who listens doesn't touch the phone, so its screen would go dark in the middle of the story.
 * The browser lets go of the lock whenever the page is hidden, and we have to ask again.
 */
export function stayAwakeInStories() {
  let lock: WakeLockSentinel | undefined
  let asked = 0

  async function update() {
    const mine = ++asked
    if (!isInStory() || document.visibilityState !== 'visible') {
      void lock?.release()
      lock = undefined
      return
    }
    if (lock && !lock.released) return
    try {
      const got = await navigator.wakeLock.request('screen')
      if (mine === asked) lock = got
      else void got.release() // they left the story, or a newer question is on its way
    } catch {
      // An old phone, or one that saves battery. The story goes on, and the next scene asks again.
    }
  }

  useGame.subscribe((now, before) => {
    if (now.screen !== before.screen) void update()
  })
  document.addEventListener('visibilitychange', () => void update())
}
