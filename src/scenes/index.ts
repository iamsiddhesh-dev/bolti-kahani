import { away } from './away'
import { doubt } from './doubt'
import { home } from './home'
import { nobody } from './nobody'
import { morning } from './morning'
import type { Scene } from './scene'
import { shout } from './shout'
import { truth } from './truth'

/** Every scene, in the order of the story. A new scene is one folder and one line here. */
export const SCENES = { home, morning, shout, truth, nobody, doubt, away }
export type Screen = keyof typeof SCENES

const names = Object.keys(SCENES) as Screen[]
export const FIRST = names[1]
export const sceneAfter = (name: Screen): Screen | undefined => names[names.indexOf(name) + 1]
export const storyOf = (name: Screen) => (SCENES[name] as Scene).story
