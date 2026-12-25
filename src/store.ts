import { create } from 'zustand'

export type Screen = 'home' | 'shout'
/** What the flower mic shows. It must always be true. */
export type Mic = 'off' | 'ready' | 'speak' | 'hearing' | 'missed' | 'done'
/** The part of the scene we are in, for the words on screen. */
export type Beat = 'intro' | 'line' | 'action' | 'wolf' | 'end'

type Game = {
  /** The people are loaded and the story can start. */
  ready: boolean
  screen: Screen
  beat: Beat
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
  mic: 'off',
  lit: [],
  said: false,
  help: false,
  hindi: true,
}))
