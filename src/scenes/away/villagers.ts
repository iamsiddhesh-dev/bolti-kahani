import { Mesh, Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { cupShape } from '../../cast/cup'
import type { Rig } from '../../cast/rig'
import { smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { materials } from '../../world/material'
import { BOY_SPOT } from '../../world/places'
import { angleTo, clipOffset, handsOnHips, turnTo } from '../crowd'
import { BEHIND_BOY, BESIDE_BOY, END_CROWD, TO_WOLF } from './spots'
import { T } from './timeline'

const DADA_JI = 0
const AUNTY = 1

/** They stand behind him, cheer when the wolf is gone, and say well done. */
export function makeVillagers({ villagers, faces, boy }: Company) {
  const cup = new Mesh(cupShape(), materials.flock)
  const hand = new Vector3()

  function cheer(villager: Rig, i: number, now: number, amount: number) {
    if (amount <= 0) return
    const height = villager.person.height ?? 1
    villager.root.position.y += Math.abs(Math.sin(now * 6 + i * 1.3)) * 0.2 * amount
    for (const side of [1, -1]) {
      if (side < 0 && i % 3 === 2) continue
      const up = new Vector3(side * 0.36, (1.95 + Math.sin(now * 9 + i + side) * 0.08) * height, 0.18)
      villager.reach(side > 0 ? 'ArmL' : 'ArmR', up, new Vector3(side * 1.1, 1.5, 0), amount)
    }
  }

  function patHead(dada: Rig, now: number, amount: number) {
    if (amount <= 0) return
    dada.root.updateWorldMatrix(true, false)
    boy.bones.Head.getWorldPosition(hand)
    hand.y += 0.3 + Math.abs(Math.sin(now * 6)) * 0.06
    dada.root.worldToLocal(hand)
    dada.bend(0.18 * amount)
    dada.reach(hand.x > 0 ? 'ArmL' : 'ArmR', hand, new Vector3(Math.sign(hand.x) * 0.9, 1.1, 0.2), amount)
  }

  function drinkTea(aunty: Rig, t: number, now: number) {
    cup.visible = t > T.tea - 0.6
    if (!cup.visible) return
    const height = aunty.person.height ?? 1
    const sip = t > T.safe ? smooth(0.3, 0.7, Math.sin(now * 1.1)) : 0
    hand.set(0.16 - sip * 0.09, (1.2 + sip * 0.3) * height, 0.38 - sip * 0.08)
    aunty.reach('ArmL', hand, new Vector3(0.8, 0.8, 0.1), 1)
    aunty.root.updateWorldMatrix(false, false)
    cup.position.copy(hand).add(new Vector3(-0.03, 0.07, 0.07)).applyMatrix4(aunty.root.matrixWorld)
  }

  function update(t: number, now: number, dt: number) {
    villagers.forEach((villager, i) => {
      const { root } = villager
      const isDada = i === DADA_JI
      const atEnd = t > T.safe
      const place = atEnd ? END_CROWD[i] : isDada && t > T.well - 0.4 ? BESIDE_BOY : BEHIND_BOY[i]
      root.scale.setScalar(1)
      root.position.set(place.x, heightAt(place.x, place.z), place.z)
      const toBoy = angleTo(BOY_SPOT.x - place.x, BOY_SPOT.z - place.z)
      const looks = smooth(T.well - 0.5 + i * 0.05, T.well + i * 0.05, t)
      root.rotation.y = atEnd ? -0.1 - place.x * 0.08 : turnTo(TO_WOLF, toBoy, looks)
      const waving = t > T.bye + i * 0.12 && i % 3 !== 1
      villager.play(waving ? 'Wave' : i % 3 === 2 ? 'Idle' : 'Idle_Neutral', { fade: 0.25, offset: clipOffset(i) })
      villager.update(dt)

      const shouting = smooth(T.heard, T.heard + 0.15, t) * (1 - smooth(T.hit + 0.4, T.hit + 0.9, t))
      const joy = smooth(T.gone, T.gone + 0.15, t) * (1 - smooth(T.well - 0.6 + i * 0.08, T.well - 0.2 + i * 0.08, t))
      if (t < T.gone && i % 2 === 0) handsOnHips(villager, 1)
      villager.bend(0.14 * shouting)
      if (!isDada) cheer(villager, i, now, joy)
      else cheer(villager, i, now, joy * (1 - smooth(T.well - 0.6, T.well - 0.4, t)))
      if (isDada) patHead(villager, now, smooth(T.well - 0.2, T.well + 0.2, t) * (1 - smooth(T.safe - 0.1, T.safe, t)))
      if (i === AUNTY) drinkTea(villager, t, now)

      const talks =
        (isDada && ((t > T.gone + 0.1 && t < T.gone + 2.9) || (t > T.well && t < T.well + 2.3))) ||
        (i === AUNTY && t > T.tea && t < T.tea + 1.4)
      const chatter = 0.2 + Math.abs(Math.sin(now * 11) * Math.sin(now * 4.3 + 1)) * 0.6
      faces[i].openMouth(talks ? chatter : joy * 0.8, talks ? 0 : 0.5)
      faces[i].shutEyes((now + i * 0.7) % 3.9 < 0.13)
    })
  }
  return { cup, update }
}
