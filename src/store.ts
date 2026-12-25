import { create } from 'zustand'
import type { Screen } from './scenes'
import type { Words } from './scenes/scene'

/** What the flower mic shows. It must always be true. */
export type Mic = 'off' | 'ready' | 'speak' | 'hearing' | 'missed' | 'together' | 'done'

type Game = {
  /** The people are loaded and the story can start. */
  ready: boolean
  screen: Screen
  /** The part of the scene we are in. Every scene has its own, but 'line' and 'end' mean the same in all. */
  beat: string
  /** What the narrator says when the child is stuck. It takes the place of the line for a moment. */
  aside: Words | null
  mic: Mic
  /** Which words of the line have been heard. */
  lit: boolean[]
  /** The whole line is said, so the story can move on. */
  said: boolean
  help: boolean
  hindi: boolean
}

export const useGame = create<Game>(() => ({
  ready: false,
  screen: 'home',
  beat: 'intro',
  aside: null,
  mic: 'off',
  lit: [],
  said: false,
  help: false,
  hindi: true,
}))
