import { Group, Vector3 } from 'three'
import type { Actors, Company } from '../../cast/company'
import { CALM, FLOCK, type Sheep, type SheepMood } from '../../cast/sheep'
import { clamp, smooth } from '../../math'
import { inVillage } from '../../stage/onScreen'
import { useGame } from '../../store'
import { onGround } from '../../world/ground'
import { tapped } from './touch'

const NEAR: Sheep[] = [
  { x: -1.35, z: -0.6, turn: 0.7, size: 1 },
  { x: 1.75, z: -0.4, turn: -0.7, size: 0.72 },
  { x: -2.6, z: -2.2, turn: 2.2, size: 1.05 },
  { x: 2.7, z: -2.4, turn: -0.9, size: 0.95 },
  FLOCK[3], FLOCK[4], FLOCK[6],
]
const NAPPING = NEAR.map((each) => ({ ...each, nap: 1 }))
const LOOKING: SheepMood = { alert: true, fright: () => 0 }
const LOOKS_SECONDS = 2.6

const secondsSince = (ms: number) => (performance.now() - ms) / 1000

/** Evening, and the sheep sleep. After the first tap it is day, and the boy flies his kite. Everyone is calm. */
export function stageHome({ boy, face, villagers, wolf, sheep, dust, shadows, placeSheep }: Company): Actors {
  const spot = onGround(0.45, -0.3)
  const right = { hand: new Vector3(), elbow: new Vector3(-1, 0.4, -0.2) }
  const left = { hand: new Vector3(), elbow: new Vector3(1, 0.2, -0.2) }
  inVillage.boy.copy(spot).y += 0.8
  inVillage.sheep = NEAR.slice(0, 4).map(({ x, z }) => onGround(x, z))
  for (const place of inVillage.sheep) place.y += 0.6

  function update(now: number, dt: number) {
    const { page, blooming, leaving } = useGame.getState()
    const isEvening = page === 'open'
    const flies = page === 'language' || (page === 'home' && !leaving)
    for (const rig of [...villagers, wolf]) rig.root.visible = false
    placeSheep(isEvening ? NAPPING : NEAR)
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
      boy.reach('ArmR', right.hand.set(-0.27, 1.32 + pull, 0.26), right.elbow, 1)
      boy.reach('ArmL', left.hand.set(0.12, 1.02 + pull, 0.36), left.elbow, 1)
    }
    boy.bones.WristR.getWorldPosition(inVillage.hand)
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
