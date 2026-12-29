import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { makeCups } from '../../cast/cup'
import { pose, waveFreeHand } from '../../cast/gestures'
import type { Rig } from '../../cast/rig'
import { smooth } from '../../math'
import { heightAt } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { angleTo, clapOnce, clipOffset, handsOnHips, lips, nod, turnTo } from '../crowd'
import { BEHIND_BOY, BESIDE_BOY, END_CROWD, TO_WOLF } from './spots'
import { T } from './timeline'

const DADA_JI = 0
const AUNTY = 1

/** They stand behind him, are glad when the wolf is gone, and say well done. */
export function makeVillagers({ villagers, faces, boy }: Company) {
  const cup = makeCups(1)
  const hand = new Vector3()

  /** Some clap once and the others nod, not all in the same moment. */
  function beGlad(villager: Rig, i: number, t: number) {
    const since = t - T.gone - 0.2 - ((i * 0.37) % 0.6)
    if (i % 2 && !villager.hasStick) clapOnce(villager, since)
    else nod(villager, since)
  }

  function patHead(dada: Rig, now: number, amount: number) {
    if (amount <= 0) return
    dada.root.updateWorldMatrix(true, false)
    boy.bones.Head.getWorldPosition(hand)
    hand.y += 0.3 + Math.sin(now * 3) * 0.03
    dada.root.worldToLocal(hand)
    dada.bend(0.18 * amount)
    // His free hand lies on the boy's hair. The other one has the stick.
    const { x, y, z } = hand
    pose(dada, 1, { at: [x + 0.06, y, z - 0.13], elbow: [0.9, 1.1, 0.2], fingers: [-0.4, -0.12, 0.9], palm: [0, -1, -0.12], curl: 0.2 }, amount)
  }

  function drinkTea(aunty: Rig, t: number, now: number) {
    cup.mesh.visible = t > T.tea - 0.6
    if (!cup.mesh.visible) return
    const takes = smooth(T.tea - 0.6, T.tea - 0.2, t)
    cup.hold(aunty, 0, t > T.safe ? smooth(0.3, 0.7, Math.sin(now * 1.1)) : 0, takes)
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
      villager.play(i % 3 === 2 ? 'Idle' : 'Idle_Neutral', { fade: 0.25, offset: clipOffset(i) })
      villager.update(dt)

      const shouting = smooth(T.heard, T.heard + 0.15, t) * (1 - smooth(T.hit + 0.4, T.hit + 0.9, t))
      const joy = smooth(T.gone, T.gone + 0.15, t) * (1 - smooth(T.well - 0.6 + i * 0.08, T.well - 0.2 + i * 0.08, t))
      if (i % 2 === 0) handsOnHips(villager, 1 - smooth(T.gone, T.gone + 0.5, t))
      villager.bend(0.14 * shouting)
      beGlad(villager, i, t)
      nod(villager, t - T.bye - 0.6 - ((i * 0.37) % 1.2))
      if (isDada) patHead(villager, now, smooth(T.well - 0.2, T.well + 0.2, t) * (1 - smooth(T.safe - 0.1, T.safe, t)))
      if (isDada) waveFreeHand(villager, now, smooth(T.bye + 0.3, T.bye + 0.8, t))
      if (i === AUNTY) drinkTea(villager, t, now)

      const talks =
        (isDada && t > T.gone && t < T.tea) || (i === AUNTY && t > T.tea && t < T.safe)
      faces[i].openMouth(talks ? lips() : joy * 0.2, talks ? 0 : 0.8)
      faces[i].shutEyes((now + i * 0.7) % 3.9 < 0.13)
    })
  }
  return { cup: cup.mesh, update }
}
