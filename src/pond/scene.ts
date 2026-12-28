import { Group } from 'three'
import type { Actors, Company } from '../cast/company'
import { clamp } from '../math'
import { storyOf } from '../scenes'
import { clock } from '../scenes/clock'
import { voiceLoudness } from '../sound'
import { frame, type Frame } from '../stage/shot'
import { useGame } from '../store'
import type { Pondside } from './pondside'
import { WATER } from './shore'

/** Where the two of them are. */
export const FAIRY_AT = { x: 18.9, z: -42.3 }
export const MAN_AT = { x: 20.5, z: -45.7 }
export const TO_MAN = Math.atan2(MAN_AT.x - FAIRY_AT.x, MAN_AT.z - FAIRY_AT.z)
export const TO_FAIRY = TO_MAN + Math.PI

/** Only the woodcutter and the fairy are in these scenes. `act` places them for each frame. */
export function stageAtPond(company: Company, act: (pond: Pondside, t: number, now: number, dt: number) => void): Actors {
  const { boy, villagers, wolf, sheep, bush, shadows } = company
  function update(now: number, dt: number) {
    for (const { root } of [boy, wolf, ...villagers]) root.visible = false
    bush.mesh.visible = false
    shadows.clear()
    sheep.update(now, { alert: false, fright: () => 0 })
    const pond = company.atPond()
    pond.open()
    act(pond, clock.t, now, dt)
  }
  return { group: new Group(), update }
}

/** Heights are from the water. */
export const near = ([x, y, z]: [number, number, number], [atX, atY, atZ]: [number, number, number], fov: number): Frame =>
  frame([x, WATER + y, z], [atX, WATER + atY, atZ], fov)

export const VIEW = {
  /** The whole place, from above. */
  high: near([23, 3.7, -49.8], [19.6, 0.35, -42.6], 46),
  /** Past the woodcutter, to the water in front of him. */
  over: near([22.75, 2.15, -47.75], [19.65, 0.72, -43.7], 46),
  overClose: near([22.5, 2.05, -47.7], [20.1, 0.75, -43.7], 46),
  fairy: near([19.95, 1.15, -45.3], [18.93, 0.6, -42.3], 38),
  fairyClose: near([19.75, 1.1, -44.8], [18.93, 0.64, -42.3], 37),
  man: near([19.2, 1.55, -42.2], [20.6, 1.22, -45.7], 41),
  /** With room for the child's card below him. */
  manSpeaks: near([19.35, 1.75, -42.6], [20.56, 1.5, -45.7], 41),
  manClose: near([19.55, 1.8, -43.3], [20.5, 1.68, -45.7], 36),
}

/** How loud the fairy speaks now. What the people in a story say stands in quotes, and here that is only her. */
export function fairyLoudness() {
  const { screen, beat, aside } = useGame.getState()
  const words = aside ?? storyOf(screen)?.captions[beat]
  return words?.en.startsWith('“') ? voiceLoudness() : 0
}

/** Her mouth moves when she speaks, and she smiles when she doesn't. */
export function moveLips({ fairy }: Pick<Pondside, 'fairy'>, smile = 0) {
  const loud = fairyLoudness()
  if (loud > 0.04) fairy.face.openMouth(0.15 + loud * 0.6, 0.3)
  else fairy.face.openMouth(0.22 * smile, 0.9)
}

/** A slow no with the head. `since` is the time since it starts, in seconds. */
export const shakeHead = (since: number) => Math.sin(clamp(since / 1.1) * Math.PI * 4) * 0.3 * (since < 1.1 ? 1 : 0)

/** Moves a number softly to where it should be. */
export const follow = (value: number, goal: number, speed: number, dt: number) =>
  value + (goal - value) * (1 - Math.exp(-dt * speed))
