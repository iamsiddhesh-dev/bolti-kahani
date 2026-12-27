import { Vector3 } from 'three'
import type { Company } from '../../cast/company'
import { clamp, smooth } from '../../math'
import { heightAt, pointOnPath } from '../../world/ground'
import { BOY_SPOT } from '../../world/places'
import { callOut, SIDES } from '../callOut'
import { angleTo, turnTo } from '../crowd'
import { T } from './timeline'
import { wolfAt } from './wolf'

const RUN = T.go + 1.5
const point = new Vector3()
const direction = new Vector3()

/** He sees the wolf, calls for help, waits for people who don't come, and runs to get them. */
export function moveBoy({ boy, face, dust }: Company, t: number, now: number, dt: number) {
  const { root } = boy
  const size = boy.person.height!
  const wolf = wolfAt(t)
  const toWolf = angleTo(wolf.x - BOY_SPOT.x, wolf.z - BOY_SPOT.z)
  const toVillage = Math.PI - 0.15

  root.position.copy(BOY_SPOT)
  root.scale.setScalar(1)
  root.rotation.y = turnTo(toWolf, toVillage, smooth(T.turn, T.turn + 0.45, t))
  face.openMouth(0)
  face.shutEyes(now % 3.7 < 0.13)

  const running = t > RUN
  boy.play(running ? 'Run' : 'Idle', { fade: 0.12, speed: running ? 1.5 : 1.3 })
  boy.update(dt)

  beScared()
  callOut({ boy, face }, t, now, { speak: T.speak, heard: T.heard, done: T.follow + 0.4 })
  if (t > T.quiet) waitForNobody()
  if (t > T.go) runForHelp()

  function beScared() {
    if (t > T.heard) return
    const jump = Math.sin(clamp((t - T.see - 0.35) / 0.4) * Math.PI)
    const scared = smooth(T.see + 0.3, T.see + 0.5, t)
    const breathing = smooth(T.speak, T.speak + 0.4, t)
    root.position.y += jump * 0.12
    root.position.x += Math.sin(now * 38) * 0.003 * scared * (1 - breathing) // he shakes
    face.openMouth(scared * (1 - breathing) * (0.3 + jump * 0.6))
    if (jump > 0.05) face.shutEyes(false)
    // He looks back at the wolf now and then.
    const back = smooth(T.turn + 1, T.turn + 1.2, t) * Math.max(0, Math.sin(now * 1.4)) ** 4 * (1 - breathing)
    boy.turnHead(0.9 * back, 0)
    for (const { arm, side } of SIDES) {
      const cheek = new Vector3(side * 0.17, 1.28 * size + jump * 0.12, 0.17)
      boy.reach(arm, cheek, new Vector3(side * 1.1, 0.4, 0.1), scared * (1 - breathing))
    }
  }

  /** One hand over his eyes, looking down the path. Then his shoulders drop. */
  function waitForNobody() {
    const look = smooth(T.quiet, T.quiet + 0.1, t) * (1 - smooth(T.quiet + 3, T.quiet + 3.6, t))
    const sad = smooth(T.quiet + 3.2, T.quiet + 3.8, t) * (1 - smooth(T.go - 0.1, T.go, t))
    boy.turnHead(Math.sin(now * 1.2) * 0.4 * look, 0.35 * sad)
    boy.reach('ArmR', new Vector3(-0.1, 1.62 * size, 0.24), new Vector3(-0.9, 1.2 * size, 0.2), look)
    root.scale.y = 1 - sad * 0.025
  }

  function runForHelp() {
    const atWolf = smooth(T.go + 0.05, T.go + 0.25, t) * (1 - smooth(T.go + 0.95, T.go + 1.2, t))
    boy.turnHead(1.1 * atWolf, 0)
    face.openMouth(0.35)
    if (!running) return
    const run = (t - RUN) * 3.6
    // First to the top of the path, then down it.
    const toPath = clamp(run / 2.3)
    pointOnPath(0.985 - Math.max(0, run - 1.4) * 0.0165, 0, point, direction)
    const x = BOY_SPOT.x + (point.x - BOY_SPOT.x) * toPath
    const z = BOY_SPOT.z + (point.z - BOY_SPOT.z) * toPath
    root.position.set(x, heightAt(x, z), z)
    root.rotation.y = turnTo(toVillage, angleTo(-direction.x, -direction.z), smooth(0.3, 0.9, toPath))
    if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) dust.add(root.position, 0.8)
  }
}
