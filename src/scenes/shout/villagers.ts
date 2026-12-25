import { Group, Vector3 } from 'three'
import type { Company } from '../../cast/company'
import type { Rig } from '../../cast/rig'
import { Sign } from '../../cast/sign'
import { clamp, easeOut, lerp, smooth } from '../../math'
import { heightAt, pointOnPath } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { T } from './timeline'

type Life = {
  x: number
  z: number
  facing: number
  /** What they do before the shout. */
  clip: 'Idle' | 'Idle_Neutral' | 'Interact' | 'Wave'
  /** Where they stop on the hill. */
  end: { x: number; z: number }
}
const LIVES: Life[] = [
  { x: -4.6, z: -45.6, facing: 0.9, clip: 'Idle', end: { x: 0.75, z: -4.3 } },
  { x: 0.7, z: -47.2, facing: 1.3, clip: 'Interact', end: { x: -1, z: -3.9 } },
  { x: -6.7, z: -44.4, facing: 2.2, clip: 'Idle_Neutral', end: { x: 1.95, z: -3.7 } },
  { x: 3.6, z: -46.2, facing: -1.9, clip: 'Interact', end: { x: -2.15, z: -4.5 } },
  { x: -1.4, z: -44, facing: -1.6, clip: 'Idle', end: { x: 0, z: -5.4 } },
  { x: -8.8, z: -46.6, facing: 1.4, clip: 'Idle_Neutral', end: { x: 2.9, z: -4.8 } },
  { x: 2.2, z: -51, facing: 0.3, clip: 'Idle', end: { x: -3, z: -3.3 } },
  { x: -3.2, z: -51.2, facing: 0.6, clip: 'Wave', end: { x: 1.35, z: -5.5 } },
]
const CONFUSED = [0, 1, 3, 4]

/** How far up the path the first runner is, 0 to 1. The cuts hide the parts of the climb we skip. */
export function runProgress(t: number) {
  if (t < T.run) return 0.02 + 0.1 * smooth(T.village + 1.1, T.run, t)
  if (t < T.climb) return lerp(0.15, 0.42, (t - T.run) / (T.climb - T.run))
  if (t < T.arrive) return lerp(0.5, 0.79, (t - T.climb) / (T.arrive - T.climb))
  return lerp(0.86, 1, easeOut(clamp((t - T.arrive) / 1.5)))
}

/** Turns from one angle to another the short way round. */
function turnTo(from: number, to: number, k: number) {
  const full = Math.PI * 2
  const gap = ((((to - from + Math.PI) % full) + full) % full) - Math.PI
  return from + gap * k
}
const angleTo = (x: number, z: number) => Math.atan2(x, z)

/** One frame of one villager. The clock says which of these three parts they are in. */
type Moment = { villager: Rig; life: Life; i: number; t: number; now: number }

/** When villager `i` jumps, and when they start to run. Not all at once. */
function reactionTimes(i: number) {
  const late = (i * 0.37) % 0.5
  const jump = T.village + 0.12 + late * 0.5
  return { late, jump, go: jump + 0.72 }
}
const laneOf = (i: number) => ((i % 3) - 1) * 0.95 + Math.sin(i * 7) * 0.18
const clipOffset = (i: number) => (i * 0.23) % 1

const point = new Vector3()
const direction = new Vector3()

function hearTheShout({ villager, life, i, t }: Moment) {
  const { root } = villager
  const { late, jump, go } = reactionTimes(i)
  const hears = smooth(T.heard + 0.2, T.heard + 0.8, t - late * 0.4)
  const toHill = angleTo(4 - life.x, -30 - life.z)
  root.position.set(life.x, 0, life.z)
  root.rotation.y = turnTo(life.facing, toHill, Math.max(hears * 0.55, smooth(jump, jump + 0.25, t)))
  if (t < jump) {
    villager.play(life.clip, { fade: 0.3, offset: (i * 0.31) % 1 })
    return { hop: 0, running: false, headTurn: hears * 0.5 }
  }
  const headTurn = hears * (1 - smooth(jump, jump + 0.2, t)) * 0.5
  if (t < go) {
    const inAir = Math.sin(clamp((t - jump) / 0.34) * Math.PI)
    villager.play('HitRecieve', { fade: 0.08, speed: 0.85 })
    root.scale.y = 1 + inAir * 0.08
    return { hop: inAir * 0.34, running: false, headTurn }
  }
  const k = clamp((t - go) / 2.4)
  pointOnPath(0.02 + (i % 4) * 0.012, laneOf(i), point, direction)
  villager.play('Run', { fade: 0.14, speed: 1.25, offset: clipOffset(i) })
  root.rotation.y = angleTo(point.x - life.x, point.z - life.z)
  root.position.lerp(point.setY(0), k * k * 0.5 + k * 0.5)
  return { hop: 0, running: true, headTurn }
}

function runUpHill({ villager, i, t, now }: Moment, wasCut: boolean) {
  pointOnPath(runProgress(t) - i * 0.02 - (i % 2) * 0.006, laneOf(i), point, direction)
  villager.root.position.copy(point)
  villager.root.rotation.y = angleTo(direction.x, direction.z) + Math.sin(now * 3 + i) * 0.06
  villager.play('Run', { fade: wasCut ? 0 : 0.1, speed: 1.3 + (i % 3) * 0.08, offset: clipOffset(i) })
  return { hop: 0, running: true, headTurn: 0 }
}

function gatherRoundBoy({ villager, life, i, t }: Moment) {
  const { root } = villager
  const k = smooth(T.arrive + i * 0.09, T.arrive + 1.35 + i * 0.13, t)
  pointOnPath(runProgress(t) - i * 0.022, laneOf(i), point, direction)
  root.position.set(lerp(point.x, life.end.x, k), 0, lerp(point.z, life.end.z, k))

  const toBoy = angleTo(BOY_SPOT.x - life.end.x, BOY_SPOT.z - life.end.z)
  const ahead = angleTo(life.end.x - point.x + direction.x * 2, life.end.z - point.z + direction.z * 2)
  root.rotation.y = k < 0.95 ? turnTo(ahead, toBoy, smooth(0.75, 1, k)) : toBoy

  const running = k < 0.92
  if (running) villager.play('Run', { fade: 0.1, speed: 1.25, offset: clipOffset(i) })
  else villager.play(i % 3 === 2 ? 'Idle' : 'Idle_Neutral', { fade: 0.25, speed: 1.7 })
  return { hop: 0, running, headTurn: 0 }
}

/** Out of breath, looking for a wolf that isn't there. */
function catchBreath({ villager, i, t, now }: Moment) {
  const start = T.arrive + 1.8 + i * 0.13
  const still = smooth(start, start + 0.5, t)
  if (still <= 0) return
  const height = villager.person.height ?? 1
  villager.root.scale.y = 1 + Math.sin(now * 7 + i) * still * 0.008
  villager.turnHead(Math.sin(now * (0.9 + (i % 3) * 0.2) + i * 2) * 0.75 * still, 0.04)
  if (i % 3 === 0) {
    const aboveEyes = new Vector3(0.09, 1.76, 0.2).multiplyScalar(height)
    villager.reach('ArmL', aboveEyes, new Vector3(0.9, 1.4, 0.3), still)
  }
  if (i % 4 === 1) {
    for (const side of [-1, 1]) {
      const hip = new Vector3(side * 0.17 * height, 1.04 * height, 0.05)
      villager.reach(side > 0 ? 'ArmL' : 'ArmR', hip, new Vector3(side * 1.2, 1.1, -0.5), still)
    }
  }
}

const DUST_EVERY = 0.12

export function makeVillagers({ villagers, dust }: Company) {
  const surprise = villagers.map(() => new Sign('!', '#ff6a1c'))
  const questions = CONFUSED.map(() => new Sign('?', '#ffc53d'))
  const signs = [...surprise, ...questions]
  const group = new Group()
  group.add(...signs.map((sign) => sign.sprite))
  const sinceDust = villagers.map(() => 0)
  const above = new Vector3()

  function update(t: number, now: number, dt: number, wasCut: boolean) {
    villagers.forEach((villager, i) => {
      const { root } = villager
      const height = villager.person.height ?? 1
      const moment: Moment = { villager, life: LIVES[i], i, t, now }
      root.scale.setScalar(1)
      const { hop, running, headTurn } =
        t < T.run ? hearTheShout(moment) : t < T.arrive ? runUpHill(moment, wasCut) : gatherRoundBoy(moment)
      root.position.y = heightAt(root.position.x, root.position.z) + hop
      villager.update(dt)
      villager.turnHead(headTurn)
      catchBreath(moment)

      if (running) sinceDust[i] += dt
      if (sinceDust[i] > DUST_EVERY) {
        sinceDust[i] = 0
        dust.add(root.position, t < T.run ? 0.8 : 1.15)
      }

      const { jump } = reactionTimes(i)
      if (t > jump && t < T.run - 0.35) {
        const pop = 1 - clamp((t - jump) / 0.16)
        surprise[i].show(above.copy(root.position).setY(root.position.y + 2.25 * height), 0.62 * (1 + pop * 0.5))
      } else {
        surprise[i].hide()
      }
    })

    questions.forEach((sign, i) => {
      const { position } = villagers[CONFUSED[i]].root
      const start = T.arrive + 2.3 + i * 0.3
      above.copy(position).setY(position.y + 2.25 + Math.sin(now * 3 + i) * 0.05)
      sign.show(above, 0.55 * smooth(start, start + 0.3, t))
    })
  }
  return { group, update, hideSigns: () => signs.forEach((sign) => sign.hide()) }
}
