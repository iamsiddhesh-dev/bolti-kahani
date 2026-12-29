import { create } from 'zustand'
import type { PageName } from './pages/names'
import { useProgress } from './progress'
import type { Screen } from './scenes'
import type { Words } from './scenes/scene'

/** What the flower mic shows. It must always be true. 'next' is while the narrator says that it's the child's turn next.
 * Nobody should think the child was too quiet when it was something else: 'blocked' is when we may not use the mic, or there is
 * none. 'offline' is without internet, and 'resting' when today's speaking time is used up. */
export type Mic = 'off' | 'next' | 'ready' | 'speak' | 'hearing' | 'missed' | 'blocked' | 'offline' | 'resting' | 'together' | 'done'

/** The free talk, with Dada ji or the fairy. */
export type Talk = {
  /** Something the child can say, after they were quiet. */
  hint: Words | null
  /** The one the child talks with. */
  partner: 'waiting' | 'thinking' | 'talking'
  /** How many times they have answered. The village listens more each time. */
  answers: number
  /** A child said they are in real trouble, so the button with the phone numbers for help stays on screen. */
  helpline: boolean
  /** The page with these numbers is open, and the story stands still. */
  helping: boolean
}
export const NO_TALK: Talk = { hint: null, partner: 'waiting', answers: 0, helpline: false, helping: false }

type Game = {
  /** The people are loaded and the story can start. */
  ready: boolean
  /** The village is drawn and can be seen. Before that there is only the curtain, so nobody sees half a page. */
  open: boolean
  screen: Screen
  /** What is shown over the village while no story plays. */
  page: PageName
  /** Today's new flower is on its way to the tail of the kite. */
  blooming: boolean
  /** After a story: "See you in the next story!" */
  goodbye: boolean
  /** The storyteller explains the browser's question about the mic. */
  asking: boolean
  /** The child has let the kite go. It waits for the answer about the mic. */
  starting: boolean
  /** The big kite flies off, and the story starts. */
  leaving: boolean
  /** The kite is still in the sky. It ends a moment after the story has started, when its paper has opened like a window. */
  flying: boolean
  /** The child tapped Home in a story. Nothing moves while we ask if they want to stop. */
  stopping: boolean
  /** The part of the scene we are in. Every scene has its own, but 'line' and 'end' mean the same in all. */
  beat: string
  /** What the narrator says when the child is stuck. It takes the place of the line for a moment. */
  aside: Words | null
  mic: Mic
  /** Which words of the line have been heard. */
  lit: boolean[]
  /** The whole line is said, so the story can move on. */
  said: boolean
  talk: Talk
  help: boolean
}

export const useGame = create<Game>(() => ({
  ready: false,
  open: false,
  screen: 'home',
  page: useProgress.getState().welcomed ? 'home' : 'open',
  blooming: false,
  goodbye: false,
  asking: false,
  starting: false,
  leaving: false,
  flying: false,
  stopping: false,
  beat: 'intro',
  aside: null,
  mic: 'off',
  lit: [],
  said: false,
  talk: NO_TALK,
  help: false,
}))
