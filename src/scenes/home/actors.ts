import { Group } from 'three'
import type { Actors, Company } from '../../cast/company'
import { pose } from '../../cast/gestures'
import { CALM, FLOCK, type Sheep, type SheepMood } from '../../cast/sheep'
import { clamp, smooth } from '../../math'
import { inVillage } from '../../stage/onScreen'
import { useGame } from '../../store'
import { onGround } from '../../world/ground'
import { tapped } from './touch'

const NEAR: Sheep[] = [
  { x: -1.3, z: -0.6, turn: 0.32, size: 1 },
  { x: 1.75, z: -0.4, turn: -0.7, size: 0.72 },
  { x: -2.6, z: -2.2, turn: 2.2, size: 1.05 },
  { x: 2.7, z: -2.4, turn: -0.9, size: 0.95 },
  FLOCK[3], FLOCK[4], FLOCK[6],
]
const LOOKING: SheepMood = { alert: true, fright: () => 0 }
const LOOKS_SECONDS = 2.6
const ON_STRING = { fingers: [-0.5, 0.1, 0.85], palm: [-0.85, 0, -0.5], curl: 1 } satisfies Partial<Parameters<typeof pose>[2]>

const secondsSince = (ms: number) => (performance.now() - ms) / 1000

/** The boy in his village, with his sheep. After the first tap he flies his kite. Everyone is calm. */
export function stageHome({ boy, face, villagers, wolf, sheep, dust, shadows, placeSheep }: Company): Actors {
  const spot = onGround(0.45, -0.3)
  inVillage.boy.copy(spot).y += 0.8
  inVillage.sheep = NEAR.slice(0, 4).map(({ x, z }) => onGround(x, z))
  for (const place of inVillage.sheep) place.y += 0.6

  function update(now: number, dt: number) {
    const { page, blooming, leaving } = useGame.getState()
    const flies = page === 'language' || (page === 'home' && !leaving)
    for (const rig of [...villagers, wolf]) rig.root.visible = false
    placeSheep(NEAR)
    sheep.update(now, secondsSince(tapped.sheep) < LOOKS_SECONDS ? LOOKING : CALM)

    boy.root.visible = true
    boy.root.position.copy(spot)
    boy.root.rotation.y = -0.24
    // One wave to say hello, then he stands still for a while.
    boy.play(!flies && now % 11 < 2.6 ? 'Wave' : 'Idle_Neutral', { fade: 0.4, speed: 0.85 })
    boy.update(dt)

    // He looks up at his kite. A tap makes him look at the child and nod once.
    const since = secondsSince(tapped.boy)
    const looks = smooth(0, 0.25, since) * (1 - smooth(1.5, 2, since))
    const nod = Math.sin(clamp((since - 0.3) / 0.8) * Math.PI) * 0.3
    const up = flies ? -0.3 : -0.04
    boy.turnHead(Math.sin(now * 0.35) * 0.12 * (1 - looks), up * (1 - looks) + looks * nod)
    if (flies) {
      const pull = Math.sin(now * 0.8) * 0.03
      // Both hands are closed round the string, one above the other.
      pose(boy, -1, { ...ON_STRING, at: [0.2, 0.99 + pull, 0.17], elbow: [1, 0.4, -0.1] }, 1)
      pose(boy, 1, { ...ON_STRING, at: [0.02, 0.83 + pull * 0.6, 0.2], elbow: [1, 0.3, -0.1] }, 1)
    }
    boy.root.updateWorldMatrix(true, true)
    boy.bones.WristR.localToWorld(inVillage.hand.copy(boy.inRightGrip))
    face.openMouth((blooming ? 0.45 : 0.28) + looks * 0.15, 1)
    face.shutEyes(now % 3.9 < 0.13)

    dust.clear()
    shadows.clear()
    shadows.add(spot.x, spot.z, 0.3)
    // The kite is not in the village, but its shadow glides over the grass.
    if (flies) shadows.add(-1.1 + Math.sin(now * 1.05) * 0.16, -1.5 + Math.cos(now * 0.7) * 0.08, 0.62)
  }
  return { group: new Group(), update }
}
