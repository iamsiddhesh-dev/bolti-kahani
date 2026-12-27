import { Group, Vector3 } from 'three'
import type { Actors, Company } from '../../cast/company'
import { CALM } from '../../cast/sheep'
import { useGame } from '../../store'
import { onGround } from '../../world/ground'

/** The boy waves hello on his hill. When a new flower opens he throws up his arms and jumps. */
export function stageHome({ boy, face, villagers, wolf, sheep, dust, shadows }: Company): Actors {
  const spot = onGround(0.62, -0.4)
  const hand = new Vector3()
  const elbow = new Vector3()
  let joy = 0

  function update(now: number, dt: number) {
    for (const rig of [...villagers, wolf]) rig.root.visible = false
    joy += ((useGame.getState().blooming ? 1 : 0) - joy) * (1 - Math.exp(-dt * 5))
    boy.root.visible = true
    boy.root.position.copy(spot)
    boy.root.position.y += joy * Math.abs(Math.sin(now * 6)) * 0.12
    boy.root.rotation.y = -0.34
    boy.root.scale.setScalar(1)
    boy.play('Wave', { fade: 0.4, speed: 0.9 })
    boy.update(dt)
    boy.turnHead(0, -0.05 - joy * 0.3)
    for (const side of [1, -1]) {
      hand.set(side * 0.42, 1.05 + Math.sin(now * 9 + side) * 0.05, 0.05)
      boy.reach(side > 0 ? 'ArmL' : 'ArmR', hand, elbow.set(side, 0.3, -0.2), joy)
    }
    face.openMouth(0.5, 1)
    face.shutEyes(now % 3.7 < 0.13)
    sheep.update(now, CALM)
    dust.clear()
    shadows.clear()
    shadows.add(spot.x, spot.z, 0.3)
  }
  return { group: new Group(), update }
}
