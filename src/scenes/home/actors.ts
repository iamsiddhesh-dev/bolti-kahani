import { Group } from 'three'
import type { Actors, Company } from '../../cast/company'
import { CALM } from '../../cast/sheep'
import { onGround } from '../../world/ground'

/** The boy waves hello on his hill. */
export function stageHome({ boy, face, villagers, wolf, sheep, dust, shadows }: Company): Actors {
  const spot = onGround(1.15, -0.4)

  function update(now: number, dt: number) {
    for (const rig of [...villagers, wolf]) rig.root.visible = false
    boy.root.visible = true
    boy.root.position.copy(spot)
    boy.root.rotation.y = -0.42
    boy.root.scale.setScalar(1)
    boy.play('Wave', { fade: 0.4, speed: 0.9 })
    boy.update(dt)
    boy.turnHead(0, -0.05)
    face.openMouth(0.55, 1)
    face.shutEyes(now % 3.7 < 0.13)
    sheep.update(now, CALM)
    dust.clear()
    shadows.clear()
    shadows.add(spot.x, spot.z, 0.3)
  }
  return { group: new Group(), update }
}
