import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import type { Rig } from '../../cast/rig'
import { clamp, lerp, smooth } from '../../math'
import { heightAt, pointOnPath } from '../../world/ground'
import { BOY_SPOT, HILL_TREE } from '../../world/places'
import { angleTo, clipOffset, CROWD_SPOTS, handsOnHips, laneOf, turnTo } from '../crowd'
import { T } from './timeline'

const DADA_JI = 0
const AUNTY = 1
/** One looks under a sheep, and one looks behind the tree. */
const UNDER_SHEEP = { who: 2, x: 1.8, z: -3.3, facing: 0.67 }
const BEHIND_TREE = { who: 5, x: HILL_TREE.x + 0.85, z: HILL_TREE.z + 0.65, facing: -2.25 }

const point = new Vector3()
const direction = new Vector3()

/** Where villager `i` is, walking home down the path. */
function walkHome(i: number, t: number) {
  const spot = CROWD_SPOTS[i]
  const walked = Math.max(0, t - T.leave - i * 0.13)
  pointOnPath(0.97 - i * 0.012 - walked * 0.021, laneOf(i) * 0.9, point, direction)
  const k = smooth(0, 2.6, walked)
  return { x: lerp(spot.x, point.x, k), z: lerp(spot.z, point.z, k), walked }
}

function place(villager: Rig, i: number, t: number, now: number) {
  const { root } = villager
  const spot = CROWD_SPOTS[i]
  const toBoy = angleTo(BOY_SPOT.x - spot.x, BOY_SPOT.z - spot.z)
  root.scale.setScalar(1)

  if (t > T.leave) {
    const here = walkHome(i, t)
    const next = walkHome(i, t + 0.15)
    const isMoving = here.walked > 0
    const ahead = angleTo(next.x - here.x, next.z - here.z)
    root.position.set(here.x, 0, here.z)
    root.rotation.y = isMoving ? turnTo(toBoy, ahead, smooth(0, 0.6, here.walked)) : toBoy
    villager.play(isMoving ? 'Walk' : 'Idle_Neutral', { fade: 0.25, speed: 1.05, offset: clipOffset(i) })
    return
  }

  root.position.set(spot.x, 0, spot.z)
  root.rotation.y = toBoy
  villager.play(i % 3 === 2 ? 'Idle' : 'Idle_Neutral', { fade: 0.3 })
  if (i === DADA_JI) return
  // They look all over the hill, then turn to the boy one by one.
  const turned = smooth(T.stare + i * 0.09, T.stare + 0.5 + i * 0.09, t)
  root.rotation.y = turnTo(toBoy + Math.sin(now * 0.8 + i * 2) * 1.6, toBoy, turned)
}

function lookUnderSheep(villager: Rig, t: number) {
  if (t > T.tree) return
  const { root } = villager
  const down = smooth(0.1, 0.8, t)
  root.position.set(UNDER_SHEEP.x, heightAt(UNDER_SHEEP.x, UNDER_SHEEP.z) - down * 0.5, UNDER_SHEEP.z)
  root.rotation.y = UNDER_SHEEP.facing
  for (const side of [1, -1]) {
    const foot = new Vector3(side * 0.16, 0.08 + down * 0.5, side * 0.12)
    villager.reach(side > 0 ? 'LegL' : 'LegR', foot, new Vector3(side * 0.4, 0.9, 2), down)
  }
  villager.bend(1.35 * down)
  villager.turnHead(Math.sin(t * 5) * 0.3 * down, -0.35 * down)
}

function lookBehindTree(villager: Rig, t: number) {
  if (t < T.tree || t > T.ask) return
  const { root } = villager
  // Out on one side of the trunk, then out on the other.
  const side = lerp(-1.35, 1.35, smooth(T.tree + 0.75, T.tree + 1.15, t))
  const out = side * smooth(T.tree + 0.1, T.tree + 0.4, t)
  const x = BEHIND_TREE.x - out * 0.62
  const z = BEHIND_TREE.z + out * 0.78
  root.position.set(x, heightAt(x, z), z)
  root.rotation.y = BEHIND_TREE.facing
  villager.turnHead(Math.sin(t * 6) * 0.3, 0)
}

/** "It was a joke." Jaws drop, and they lean back. Then hands go to hips. */
function beCross(villager: Rig, i: number, t: number, now: number) {
  const late = (i * 0.37) % 0.35
  const gasp = smooth(T.gasp + late * 0.5, T.gasp + 0.15 + late * 0.5, t) * (1 - smooth(T.ran - 0.2, T.ran + 0.2, t))
  villager.root.position.y += Math.sin(clamp((t - T.gasp - late * 0.5) / 0.28) * Math.PI) * 0.13
  villager.bend(-0.16 * gasp)

  const cross = smooth(T.ran - 0.1 + late, T.ran + 0.4 + late, t) * (1 - smooth(T.leave, T.leave + 0.5, t))
  if (i === DADA_JI) {
    // He throws his hands up as he talks.
    const talking = cross * (1 - smooth(T.tea - 0.4, T.tea, t))
    for (const side of [1, -1]) {
      const shake = Math.sin(now * 6 + side) * 0.08
      const up = new Vector3(side * 0.48, 1.42 + shake, 0.32)
      villager.reach(side > 0 ? 'ArmL' : 'ArmR', up, new Vector3(side * 0.9, 0.7, 0), talking)
    }
    villager.bend(0.12 * talking)
    handsOnHips(villager, cross - talking)
  } else if (i % 3 !== 2) {
    handsOnHips(villager, cross)
  }
  const speaking = i === DADA_JI ? t < T.tea : i === AUNTY && t > T.tea
  villager.turnHead(Math.sin(now * (speaking ? 4.5 : 2.6) + i) * 0.2 * cross, 0.05 * cross)
  return gasp
}

export function moveVillagers(company: Company, t: number, now: number, dt: number) {
  const isTalking = (from: number, length: number) => t > from && t < from + length
  company.villagers.forEach((villager, i) => {
    place(villager, i, t, now)
    const { position } = villager.root
    position.y = heightAt(position.x, position.z)
    villager.update(dt)
    if (i === UNDER_SHEEP.who) lookUnderSheep(villager, t)
    if (i === BEHIND_TREE.who) lookBehindTree(villager, t)
    const gasp = beCross(villager, i, t, now)

    const leaving = smooth(T.leave + 0.6, T.leave + 1, t)
    villager.turnHead(Math.sin(now * 5 + i * 1.7) * 0.32 * leaving, 0.12 * leaving)

    const talks =
      (i === DADA_JI && (isTalking(T.ask + 0.1, 2.5) || isTalking(T.ran, 3.6))) ||
      (i === AUNTY && isTalking(T.tea, 1.9))
    const chatter = 0.2 + Math.abs(Math.sin(now * 11) * Math.sin(now * 4.3 + 1)) * 0.6
    company.faces[i].openMouth(talks ? chatter : gasp * 1.7)
    company.faces[i].shutEyes((now + i * 0.7) % 3.9 < 0.13)
  })
}
