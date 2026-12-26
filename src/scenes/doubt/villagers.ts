import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { makeCups, sipping } from '../../cast/cup'
import { clamp, smooth } from '../../math'
import { voiceLoudness } from '../../sound'
import { useGame } from '../../store'
import { heightAt, pointOnPath } from '../../world/ground'
import { angleTo, clipOffset, laneOf, turnTo } from '../crowd'
import { BOY_AT, BOY_STOPS, RING, TEA_SPOTS, TO_BOY } from './spots'
import { T } from './timeline'

const DADA_JI = 0
/** After how many answers each of them puts the tea down and listens. */
const LISTENS_AFTER = [0, 1, 1, 2, 2, 2, 1, 2]

/** How his right hand must turn for the stick in it to stand on the ground. */
const STICK_UPRIGHT = { fingers: new Vector3(0.45, -0.66, 0.6), palm: new Vector3(-0.8, 0, 0.6) }

const point = new Vector3()
const direction = new Vector3()

/** Moves a number softly to where it should be. */
const follow = (value: number, goal: number, speed: number, dt: number) =>
  value + (goal - value) * (1 - Math.exp(-dt * speed))

/** They drink tea. Each answer makes more of them turn and listen, and in the end they all go. */
export function makeVillagers({ villagers, faces, dust }: Company) {
  const cups = makeCups(villagers.length)
  const listens = villagers.map(() => 0)
  let thinks = 0
  let talks = 0

  /** `still` goes to 0 as he starts to run. */
  function moveDadaJi(t: number, now: number, dt: number, still: number) {
    const dada = villagers[DADA_JI]
    const { talk } = useGame.getState()
    const dadaJi = t < T.heard ? talk.dadaJi : 'waiting' // the child may have skipped the talk
    const saysAgain = t > T.again && t < T.tell
    const saysBelieve = t > T.believe && t < T.run
    const isTalking = dadaJi === 'talking' || saysAgain || saysBelieve
    thinks = follow(thinks, dadaJi === 'thinking' ? 1 : 0, 9, dt)
    talks = follow(talks, isTalking ? 1 : 0, 7, dt)
    const believes = smooth(T.believe, T.believe + 0.3, t)
    const doubts = smooth(T.again - 0.2, T.again + 0.2, t) * (1 - thinks) * (1 - believes)

    const loud = isTalking || dadaJi === 'thinking' ? voiceLoudness() : 0
    faces[DADA_JI].openMouth(loud > 0.04 ? 0.15 + loud * 0.75 : 0)
    // Down to the boy. Up at the sky when he thinks.
    const looksDown = smooth(T.stop - 0.2, T.stop + 0.3, t) * still
    dada.turnHead(-0.16 * thinks + Math.sin(now * 5) * 0.04 * talks, 0.1 * looksDown - 0.3 * thinks)
    dada.bend(0.1 * looksDown * (1 - thinks) + 0.1 * talks)

    const hip = new Vector3(-0.17, 1.04, 0.05)
    dada.reach('ArmR', hip, new Vector3(-1.2, 1.1, -0.5), doubts)
    // He thinks over a sip of tea, leaning on his stick. When he believes, he leans on it and nods.
    const calls = smooth(T.go - 0.1, T.go + 0.25, t)
    const nods = believes * (1 - calls)
    const leans = Math.max(thinks, nods)
    dada.reach('ArmR', new Vector3(-0.36, 1, 0.3), new Vector3(-1, 0.9, -0.2), leans)
    dada.turnHand('ArmR', STICK_UPRIGHT.fingers, STICK_UPRIGHT.palm, leans)
    dada.turnHead(0, Math.sin(now * 7) * 0.09 * nods)
    // "Everyone, come to the hill!" He waves his stick.
    const wave = new Vector3(-0.35 + Math.sin(now * 8) * 0.12, 1.95, 0.15)
    dada.reach('ArmR', wave, new Vector3(-1.1, 1.5, 0), calls * still)
    return Math.max(sipping(now, 0.8) * (1 - smooth(T.stop - 1, T.stop - 0.5, t)), thinks * 0.85)
  }

  function update(t: number, now: number, dt: number) {
    const { answers } = useGame.getState().talk
    villagers.forEach((villager, i) => {
      const { root } = villager
      const isDada = i === DADA_JI
      const home = TEA_SPOTS[i]
      root.scale.setScalar(1)
      root.position.copy(home)

      const isListening = t > T.heard || (answers >= LISTENS_AFTER[i] && !isDada)
      listens[i] = t < T.line && !isDada ? 0 : follow(listens[i], isListening ? 1 : 0, 3 + (i % 3), dt)
      const toRing = angleTo(RING.x - home.x, RING.z - home.z)
      const toBoy = isDada ? TO_BOY + 0.4 : angleTo(BOY_AT.x - home.x, BOY_AT.z - home.z)
      const turn = isDada ? smooth(T.stop - 0.9, T.stop - 0.3, t) : listens[i]
      root.rotation.y = turnTo(isDada ? TO_BOY - 1.1 : toRing, toBoy, turn)

      // One after the other they run to the path and up to the hill.
      const leaves = T.run + 0.12 + i * 0.09
      const k = clamp((t - leaves) / 1.5)
      if (k > 0) {
        pointOnPath(BOY_STOPS + (t - leaves) * 0.075 - i * 0.013, laneOf(i), point, direction)
        root.rotation.y = turnTo(toBoy, angleTo(point.x - root.position.x, point.z - root.position.z), clamp(k * 5))
        if (k > 0.7) root.rotation.y = angleTo(direction.x, direction.z)
        root.position.lerp(point, smooth(0, 1, k))
      }
      root.position.y = heightAt(root.position.x, root.position.z)
      villager.play(k > 0 ? 'Run' : i % 3 === 2 ? 'Idle' : 'Idle_Neutral', {
        fade: 0.2, speed: k > 0 ? 1.3 : 1, offset: clipOffset(i),
      })
      villager.update(dt)
      faces[i].openMouth(0)
      faces[i].shutEyes((now + i * 0.7) % 3.9 < 0.13)
      if (k > 0 && Math.floor(t * 7 + i * 0.3) !== Math.floor((t - dt) * 7 + i * 0.3)) dust.add(root.position, 1)

      let lift = (1 - listens[i]) * sipping(now, i)
      const still = 1 - smooth(0, 0.3, k)
      if (isDada && still > 0) lift = moveDadaJi(t, now, dt, still)
      const joy = isDada ? 0 : smooth(T.go + 0.9 + i * 0.05, T.go + 1.1 + i * 0.05, t) * (1 - clamp(k * 6))
      if (joy > 0) {
        const height = villager.person.height ?? 1
        root.position.y += Math.abs(Math.sin(now * 6 + i * 1.3)) * 0.16 * joy
        faces[i].openMouth(0.6 * joy, 0.5)
        villager.reach('ArmR', new Vector3(-0.36, 1.95 * height, 0.18), new Vector3(-1.1, 1.5, 0), joy)
      }
      cups.hold(villager, i, lift, 1 - smooth(T.go, T.go + 0.2, t))
    })
  }
  return { group: cups.mesh, update }
}
