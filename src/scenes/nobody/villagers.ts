import { Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { smooth } from '../../math'
import { Builder } from '../../world/builder'
import { heightAt } from '../../world/ground'
import { materials } from '../../world/material'
import { angleTo, clipOffset, turnTo } from '../crowd'
import { T } from './timeline'

const AUNTY = 1
const UNCLE = 2
/** They stand in a ring in the village and drink tea. */
const TEA_SPOTS = [
  { x: -4.2, z: -45.4 }, { x: -2.95, z: -44.8 }, { x: -1.6, z: -44.9 }, { x: -0.5, z: -46.3 },
  { x: -2.1, z: -46.9 }, { x: -5.3, z: -46.7 }, { x: 0.7, z: -45.3 }, { x: -3.7, z: -47.3 },
]
const RING = { x: -2.3, z: -45.9 }
const HILL = { x: 1, z: -20 }

function cupShape() {
  const b = new Builder()
  b.cylinder([0, 0, 0], 0.034, 0.048, 0.09, 'geru', { sides: 8 })
  return b.build()
}

/** They hear him and look up. Then they decide it is a joke, and turn back to their tea. */
export function makeVillagers({ villagers, faces }: Company) {
  const cups = new InstancedMesh(cupShape(), materials.flock, villagers.length)
  cups.frustumCulled = false
  const group = new Group()
  group.add(cups)
  const hand = new Vector3()
  const matrix = new Matrix4()
  const upright = new Quaternion()
  const size = new Vector3(1, 1, 1)

  function update(t: number, now: number, dt: number) {
    villagers.forEach((villager, i) => {
      const { root } = villager
      const height = villager.person.height ?? 1
      const { x, z } = TEA_SPOTS[i]
      const late = (i * 0.37) % 0.5
      const hears = smooth(T.village + late * 0.6, T.village + 0.45 + late * 0.6, t)
      const turnsBack = smooth(T.back + late, T.back + 0.6 + late, t)
      const listens = hears * (1 - turnsBack)

      // Only Uncle takes a step towards the hill, and he takes it back.
      const step = i === UNCLE ? smooth(T.ask - 0.35, T.ask + 0.15, t) * (1 - smooth(T.back - 0.1, T.back + 0.5, t)) : 0
      root.scale.setScalar(1)
      root.position.set(x + step * 0.1, 0, z + step * 0.6)
      root.position.y = heightAt(root.position.x, root.position.z)
      const toRing = angleTo(RING.x - x, RING.z - z)
      root.rotation.y = turnTo(toRing, angleTo(HILL.x - x, HILL.z - z), listens * (i === UNCLE ? 1 : 0.85))
      const isStepping = step > 0.05 && step < 0.95
      villager.play(isStepping ? 'Walk' : i % 3 === 2 ? 'Idle' : 'Idle_Neutral', { fade: 0.2, offset: clipOffset(i) })
      villager.update(dt)

      const asks = i === UNCLE && t > T.ask && t < T.ask + 1.1
      const answers = i === AUNTY && t > T.joke && t < T.joke + 2.9
      const chatter = 0.2 + Math.abs(Math.sin(now * 11) * Math.sin(now * 4.3 + 1)) * 0.6
      faces[i].openMouth(asks || answers ? chatter : 0)
      faces[i].shutEyes((now + i * 0.7) % 3.9 < 0.13)

      // "No, no": Aunty looks at Uncle, shakes her head and waves it away.
      const no = i === AUNTY ? smooth(T.joke, T.joke + 0.2, t) * (1 - smooth(T.back - 0.1, T.back + 0.3, t)) : 0
      villager.turnHead(no * (0.35 + Math.sin(now * 7) * 0.22), listens * -0.12)
      const wave = new Vector3(-0.42 + Math.sin(now * 9) * 0.13, 1.42 * height, 0.38)
      villager.reach('ArmR', wave, new Vector3(-0.8, 0.8, 0.1), no)

      const sips = (1 - listens) * smooth(0.55, 0.85, Math.sin(now * 0.9 + i * 1.9))
      hand.set(0.16 - sips * 0.09, (1.18 + sips * 0.32) * height, 0.36 - sips * 0.06)
      villager.reach('ArmL', hand, new Vector3(0.8, 0.8, 0.1), 1)
      villager.turnHead(0, -0.12 * sips)
      root.updateWorldMatrix(false, false)
      hand.add(new Vector3(-0.03, 0.07, 0.07)).applyMatrix4(root.matrixWorld)
      cups.setMatrixAt(i, matrix.compose(hand, upright, size))
    })
    cups.instanceMatrix.needsUpdate = true
  }
  return { group, update }
}
