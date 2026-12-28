import { create } from 'zustand'
import type { PageName } from './pages/names'
import { useProgress } from './progress'
import type { Screen } from './scenes'
import type { Words } from './scenes/scene'

/** What the flower mic shows. It must always be true. 'next' is while the narrator says that it's the child's turn next.
 * 'blocked' is when we may not use the mic, or there is none, so nobody thinks the child was too quiet. */
export type Mic = 'off' | 'next' | 'ready' | 'speak' | 'hearing' | 'missed' | 'blocked' | 'together' | 'done'

/** The free talk, with Dada ji or the fairy. */
export type Talk = {
  /** Something the child can say, after they were quiet. */
  hint: Words | null
  /** The one the child talks with. */
  partner: 'waiting' | 'thinking' | 'talking'
  /** How many times they have answered. The village listens more each time. */
  answers: number
  /** A child said they are in real trouble, so the phone numbers for help stay on screen. */
  helpline: boolean
}
export const NO_TALK: Talk = { hint: null, partner: 'waiting', answers: 0, helpline: false }

type Game = {
  /** The people are loaded and the story can start. */
  ready: boolean
  screen: Screen
  /** What is shown over the village while no story plays. */
  page: PageName
  /** Today's new flower is on its way to the tail of the kite. */
  blooming: boolean
  /** After a story: "See you in the next story!" */
  goodbye: boolean
  /** The storyteller explains the browser's question about the mic. */
  asking: boolean
  /** The big kite flies off, and the story starts. */
  leaving: boolean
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
  screen: 'home',
  page: useProgress.getState().welcomed ? 'home' : 'open',
  blooming: false,
  goodbye: false,
  asking: false,
  leaving: false,
  stopping: false,
  beat: 'intro',
  aside: null,
  mic: 'off',
  lit: [],
  said: false,
  talk: NO_TALK,
  help: false,
}))
