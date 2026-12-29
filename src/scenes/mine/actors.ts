import { Quaternion, Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { easeInOut, lerp, smooth } from '../../math'
import type { Axe } from '../../pond/axe'
import { FAIRY_AT, MAN_AT, moveLips, shakeHead, stageAtPond, TO_FAIRY, TO_MAN } from '../../pond/scene'
import { WATER } from '../../pond/shore'
import { voice } from '../../speech/voice'
import { nod, turnTo } from '../crowd'
import { inStep } from '../inStep'
import { FLIGHT, GAP, T } from './timeline'
import { HOMEWARD, LAST, TO_CHILD, walkAt } from './walk'

/** `side` is where they come up beside her: 1 is her left. He takes each one with the hand in front of it. */
const EXTRA = [
  { kind: 'gold', side: 1, up: T.gold, leaves: T.give },
  { kind: 'silver', side: -1, up: T.silver, leaves: T.give + GAP },
] as const
const OLD_LEAVES = T.give + GAP * 2
/** Where the gold axe stops near him, in his own space. */
const TEMPTING = new Vector3(-0.58, 0.84, 0.5)

/** "He could say yes and take the gold axe. But he did not lie!" */
const inNoLie = inStep(T.noLie + 0.3, 5.3)

const start = new Vector3()
const startTurn = new Quaternion()
/** Moves an axe from where it is now to where `goal` puts it. */
function fly({ group }: Axe, k: number, arc: number, goal: () => void) {
  if (k <= 0) return
  start.copy(group.position)
  startTurn.copy(group.quaternion)
  goal()
  if (k >= 1) return
  group.position.lerpVectors(start, group.position, k)
  group.position.y += Math.sin(k * Math.PI) * arc
  group.quaternion.slerpQuaternions(startTurn, group.quaternion, k)
}

const flight = (t: number, leaves: number) => easeInOut(Math.min(1, Math.max(0, (t - leaves) / FLIGHT)))
/** Goes up fast and down slowly, once. */
const flash = (since: number) => smooth(0, 0.25, since) * (1 - smooth(0.6, 2.2, since))

export function stageMine(company: Company) {
  return stageAtPond(company, ({ woodcutter: man, fairy, axes, water, drops, shadows }, t, now, dt) => {
    const [isWalking, isLast] = [t >= T.walk && t < T.stop, t >= T.stop]
    const { x, z } = isLast ? LAST : isWalking ? walkAt(t) : MAN_AT
    man.stand(x, z, isLast ? TO_CHILD : isWalking ? HOMEWARD : TO_FAIRY, now, dt, isWalking ? 'Walk' : 'Idle')
    shadows.add(x, z, 0.36)
    const joy = isWalking ? 0 : smooth(T.happy - 0.3, T.happy + 0.1, t)
    man.rig.root.position.y += Math.abs(Math.sin(now * 5.5)) * 0.05 * joy

    // First he looks at what she shows him, then he can't believe it, and then he is happy.
    const yes = smooth(T.heard, T.heard + 0.4, t) * (1 - smooth(T.gold - 0.4, T.gold, t))
    const told = inNoLie(t)
    const wants = smooth(0.2, 0.8, told) * (1 - smooth(2.7, 3.2, told))
    const truth = smooth(3.1, 3.6, told) * (1 - smooth(T.honest, T.honest + 0.4, t))
    const amazed = smooth(T.wow, T.wow + 0.35, t) * (1 - smooth(T.give, T.give + 0.4, t))
    man.cheer(yes, now)
    man.rig.turnHead(-0.42 * wants + shakeHead(told - 3.4) * 0.7, 0.12 * wants)
    man.heart(truth)
    man.worry(amazed)
    if (t < T.heard) man.face.openMouth(voice.level * 0.4)
    else if (wants > 0) man.face.openMouth(0.3 * wants)
    else if (truth > 0) man.face.openMouth(0.15 * truth, 0.9)
    else if (amazed > 0 || t > T.give) man.face.openMouth(isWalking ? 0.3 : 0.55, 0.9)

    const up = smooth(T.rise, T.rise + 1.6, t)
    const isSeen = up > 0
    const flashes = flash(t - T.gold - 0.5) + flash(t - T.silver - 0.5) + smooth(T.honest, T.honest + 0.5, t) * (1 - smooth(T.happy, T.happy + 1, t))
    water.glow(FAIRY_AT.x, FAIRY_AT.z, Math.max(up, smooth(0, T.rise, t)) * (1 + 0.5 * flashes))
    if (isSeen) {
      fairy.place(FAIRY_AT.x, FAIRY_AT.z, isWalking || isLast ? turnTo(TO_MAN, HOMEWARD, 0.35) : TO_MAN, up, now, dt)
      const gives = smooth(OLD_LEAVES, OLD_LEAVES + 0.5, t)
      const waves = smooth(T.walk, T.walk + 0.3, t)
      fairy.offer(axes.old, 1, now)
      if (gives > 0) fairy.invite(gives, now)
      fairy.greet(waves, now)
      if (gives > 0) {
        fairy.rig.grip(1 - gives)
        fairy.rig.gripRight(1 - gives)
      }
      nod(fairy.rig, t - T.heard - 0.6)
      nod(fairy.rig, t - T.honest)
      // She looks at the axe she talks about.
      for (const { side, up } of EXTRA) fairy.rig.turnHead(0.38 * side * smooth(up + 0.4, up + 0.8, t) * (1 - smooth(up + 2.2, up + 2.7, t)), 0)
      moveLips({ fairy }, 1)
    }

    // He catches them with his arms wide, so his face can be seen.
    const high = isWalking ? 0 : lerp(0.45, 1, smooth(T.happy - 0.3, T.happy + 0.2, t))
    for (const { kind, side, up, leaves } of EXTRA) {
      const axe = axes[kind]
      const lift = smooth(up, up + 1.1, t)
      const k = flight(t, leaves)
      if (lift > 0) {
        // They come up by themselves, one on each side of her.
        const across = side * 0.5
        axe.group.position.set(
          FAIRY_AT.x + Math.cos(TO_MAN) * across + Math.sin(TO_MAN) * 0.25,
          WATER + lerp(-1, 0.28, lift) + Math.sin(now * 1.4 + side) * 0.03,
          FAIRY_AT.z - Math.sin(TO_MAN) * across + Math.cos(TO_MAN) * 0.25,
        )
        axe.group.rotation.set(0, TO_MAN + (side > 0 ? 0 : Math.PI) + Math.sin(now * 0.9 + side) * 0.18, 0)
        axe.group.visible = true
        if (kind === 'gold') {
          // He could take it now. But he doesn’t, and it goes back to her.
          fly(axe, smooth(T.noLie, T.noLie + 1.1, t) * (1 - smooth(3.6, 5.2, told)), 0.15, () => {
            man.rig.root.updateWorldMatrix(true, false)
            man.rig.root.localToWorld(axe.group.position.copy(TEMPTING))
            axe.group.position.y += Math.sin(now * 1.7) * 0.03
            axe.group.rotation.set(0, TO_FAIRY + Math.sin(now * 1.1) * 0.25, 0)
          })
        }
        fly(axe, k, 0.45, () => man.hold(axe, side > 0 ? -1 : 1, { amount: smooth(0, 0.7, k), high, now }))
        water.ring(1 + (side + 1) / 2, FAIRY_AT.x + Math.cos(TO_MAN) * across, FAIRY_AT.z - Math.sin(TO_MAN) * across, t - up - 0.2, t < leaves ? 0.7 : 0)
      }
      const named = flash(t - up - 0.5) + (kind === 'gold' ? wants * 0.6 : 0) + 0.4 * flash(t - leaves - FLIGHT + 0.2)
      axe.update(now, lift * (lerp(0.8, 0.45, k) + 1.4 * named))
    }
    const oldGoes = flight(t, OLD_LEAVES)
    fly(axes.old, oldGoes, 0.5, () => man.strap(axes.old, 1))
    axes.old.update(now, up * (1 - oldGoes) + flash(t - OLD_LEAVES - FLIGHT + 0.2))

    const isGold = t >= T.gold
    drops.splash(0, FAIRY_AT.x, FAIRY_AT.z, isGold ? t - T.gold - 0.3 : t - T.rise - 0.4, isGold ? 0.8 : 1.1)
    drops.splash(1, FAIRY_AT.x, FAIRY_AT.z, t - T.silver - 0.3, 0.8)
    const since = t - T.rise - 0.4
    water.ring(0, FAIRY_AT.x, FAIRY_AT.z, isGold ? now % 3.2 : since, isGold ? 0.4 : since > 0 ? 1 : 0)
  })
}
