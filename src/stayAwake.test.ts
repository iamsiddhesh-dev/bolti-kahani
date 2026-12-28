import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useGame } from './store'
import { stayAwakeInStories } from './stayAwake'

type Lock = { released: boolean; release: () => Promise<void> }

const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
const locks: Lock[] = []
/** The browser's answer. It can be slow, or a no. */
let answer: () => Promise<void>
const held = () => locks.filter(({ released }) => !released).length
const settle = () => new Promise((resolve) => setTimeout(resolve, 5))

async function request() {
  await answer()
  const lock: Lock = { released: false, release: async () => void (lock.released = true) }
  locks.push(lock)
  return lock
}

vi.stubGlobal('document', page)
vi.stubGlobal('navigator', { wakeLock: { request } })
stayAwakeInStories()

/** What a browser does when the child looks at something else: it lets go by itself. */
async function show(visibilityState: 'visible' | 'hidden') {
  if (visibilityState === 'hidden') locks.forEach((lock) => (lock.released = true))
  page.visibilityState = visibilityState
  page.dispatchEvent(new Event('visibilitychange'))
  await settle()
}

async function go(screen: 'home' | 'morning' | 'shout') {
  useGame.setState({ screen })
  await settle()
}

beforeEach(async () => {
  answer = async () => {}
  await go('home')
  locks.length = 0
})
afterEach(() => show('visible'))

test('the screen stays on from the first scene until they are back home', async () => {
  expect(held()).toBe(0)
  await go('morning')
  expect(held()).toBe(1)
  await go('shout')
  expect(locks.length).toBe(1) // the same one
  await go('home')
  expect(held()).toBe(0)
})

test('it asks again when the page is back, but only in a story', async () => {
  await go('morning')
  await show('hidden')
  expect(held()).toBe(0)
  await show('visible')
  expect(held()).toBe(1)
  await go('home')
  await show('hidden')
  await show('visible')
  expect(held()).toBe(0)
})

test('an answer that comes after they left is given back', async () => {
  let say = () => {}
  answer = () => new Promise((resolve) => (say = resolve))
  await go('morning')
  await go('home')
  say()
  await settle()
  expect(locks.length).toBe(1)
  expect(held()).toBe(0)
})

test('a no is quiet, and the next scene asks again', async () => {
  answer = async () => Promise.reject(new Error('battery is low'))
  await go('morning')
  expect(held()).toBe(0)
  answer = async () => {}
  await go('shout')
  expect(held()).toBe(1)
})

// A kite that is pulled and let go is a pointerup without a click.
test.each(['click', 'pointerup'])('Safari only says yes soon after a tap: the first %s earns it, long before the story starts', async (tap) => {
  // A page that was just opened, so nothing is allowed yet.
  const opened = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  vi.stubGlobal('document', opened)
  vi.resetModules()
  const { useGame } = await import('./store')
  const { stayAwakeInStories } = await import('./stayAwake')
  stayAwakeInStories()
  const go = async (screen: 'home' | 'morning') => {
    useGame.setState({ screen })
    await settle()
  }
  let isJustTapped = false
  let isRemembered = false
  answer = async () => {
    if (!isJustTapped && !isRemembered) throw new Error('Permission was denied')
    isRemembered = true
  }
  await go('morning')
  expect(held()).toBe(0) // nobody tapped
  await go('home')

  isJustTapped = true
  opened.dispatchEvent(new Event(tap))
  await settle()
  expect(held()).toBe(0) // at home the screen may go dark
  isJustTapped = false // the question about the mic takes longer than Safari waits
  await go('morning')
  expect(held()).toBe(1)
  await go('home')
  vi.stubGlobal('document', page)
})

test.each(['click', 'pointerup'])('a %s in the story asks again if the screen is not kept on', async (tap) => {
  answer = async () => Promise.reject(new Error('battery is low'))
  await go('morning')
  answer = async () => {}
  page.dispatchEvent(new Event(tap))
  await settle()
  expect(held()).toBe(1)
})

test('a phone that has no such lock plays on', async () => {
  vi.stubGlobal('navigator', {})
  await go('morning')
  expect(useGame.getState().screen).toBe('morning')
  vi.stubGlobal('navigator', { wakeLock: { request } })
})
