import { Mesh, Quaternion, TorusGeometry, Vector3 } from 'three'
import { Face } from '../cast/face'
import type { Person } from '../cast/people'
import { Rig } from '../cast/rig'
import { lerp } from '../math'
import { SIDES } from '../scenes/callOut'
import { Builder } from '../world/builder'
import { AXE, type Axe } from './axe'
import { cloth, measureHair, underMoustache } from './dress'
import { shoreAt } from './shore'

const WOODCUTTER: Person = {
  kind: 'lungi', height: 1, width: 1.12, head: 1.42,
  colors: {
    top: '#fbe9c4', bottom: '#a8392c', clothTrim: '#ffd25a', cloth: '#2f7fb5', skin: '#a8693f', trim: '#e8cf9a', hair: '#2a1a1c',
    feet: '#6b3c22',
  },
}

/** A cloth tied round his head, with the knot at the back. Its size is 1 across. */
function headClothShape() {
  const b = new Builder()
  const band = (at: number, tilt: number, thick: number, role: 'redCloth' | 'whiteCloth', size = 1) =>
    b.add(new TorusGeometry(0.5 * size, thick, 5, 16), role, { at: [0, at, 0], rot: [Math.PI / 2 + tilt, 0, 0], shade: [0.8, 1.12], jitter: 0.06 })
  // The top is round, so it is never empty when seen from above.
  b.blob([0, 0.08, -0.02], [0.5, 0.3, 0.5], 'redCloth', { detail: 2, rough: 0.03, shade: [0.8, 1.15] })
  band(0, 0.05, 0.085, 'redCloth')
  band(0.1, -0.14, 0.08, 'redCloth', 0.95)
  band(0.05, 0.08, 0.035, 'whiteCloth', 1.13)
  b.blob([0.05, 0.06, -0.62], [0.13, 0.12, 0.1], 'redCloth', { detail: 1, rough: 0.12 })
  for (const side of [1, -1]) {
    b.quad(
      [[0.05, 0.05, -0.66], [0.05 + side * 0.12, 0.07, -0.66], [0.05 + side * 0.26, -0.3, -0.72], [0.05 + side * 0.1, -0.36, -0.74]],
      'redCloth', [1, 1, 1.15, 1.1],
    )
  }
  return b.build()
}

const Y_AXIS = new Vector3(0, 1, 0)
const alongHand = new Quaternion().setFromUnitVectors(Y_AXIS, new Vector3(1, 0, 0))
/** In the right hand the thumb is on the other side. */
const alongRightHand = new Quaternion().setFromUnitVectors(Y_AXIS, new Vector3(-1, 0, 0)).multiply(new Quaternion().setFromAxisAngle(Y_AXIS, Math.PI))
const alongBack = new Quaternion().setFromAxisAngle(Y_AXIS, Math.PI)
const turn = new Quaternion()
const place = new Vector3()

/** The man of this story. The child is him today. */
export function makeWoodcutter() {
  const rig = new Rig(WOODCUTTER)
  const face = new Face(rig, underMoustache(rig))
  const hair = measureHair(rig)
  const across = (hair.max.x - hair.min.x) * 0.92
  const headCloth = new Mesh(headClothShape(), cloth)
  headCloth.scale.set(across, across, (hair.max.z - hair.min.z) * 0.92)
  headCloth.position.set((hair.min.x + hair.max.x) / 2, hair.max.y - across * 0.3, (hair.min.z + hair.max.z) / 2)
  headCloth.rotation.x = -0.1
  rig.bones.Head.add(headCloth)

  return {
    rig,
    face,
    stand(x: number, z: number, facing: number, now: number, dt: number, doing: 'Idle' | 'Walk' = 'Idle') {
      rig.root.visible = true
      rig.root.position.set(x, shoreAt(x, z), z)
      rig.root.rotation.y = facing
      rig.play(doing)
      rig.update(dt)
      face.openMouth(0)
      face.shutEyes(now % 3.7 < 0.13)
    },
    /** An axe in one hand, over his shoulder. `high` 1 holds it up in the air. `side` 1 is his left hand. */
    hold(axe: Axe, side: 1 | -1, { amount = 1, high = 0, now = 0 } = {}) {
      const [arm, wrist] = side > 0 ? (['ArmL', 'WristL'] as const) : (['ArmR', 'WristR'] as const)
      const up = new Vector3(side * lerp(0.34, 0.3, high), lerp(0.82, 1, high), lerp(-0.46, 0.08, high)).normalize()
      const fingers = new Vector3(side * -0.5, 0.35, 0.8)
      fingers.addScaledVector(up, -fingers.dot(up)).normalize()
      const palm = new Vector3().crossVectors(fingers, up).multiplyScalar(side)
      place.set(side * lerp(0.25, 0.46, high), lerp(1.1, 1.62 + Math.sin(now * 9 + side) * 0.025, high), lerp(0.22, 0.2, high))
      rig.reach(arm, place, new Vector3(side * lerp(0.75, 1.1, high), lerp(0.7, 1.1, high), -0.15), amount)
      rig.turnHand(arm, fingers, palm, amount)
      if (side > 0) rig.grip(amount)
      else rig.gripRight(amount)
      rig.root.updateWorldMatrix(true, true)
      const hand = rig.bones[wrist]
      hand.localToWorld(axe.group.position.copy(side > 0 ? rig.inGrip : rig.inRightGrip))
      hand.getWorldQuaternion(turn).multiply(side > 0 ? alongHand : alongRightHand)
      axe.group.quaternion.copy(turn)
      axe.group.position.sub(place.set(0, AXE.grip, 0).applyQuaternion(turn))
      axe.group.visible = true
    },
    /** One more axe across his back. `side` 1 has its head at his left shoulder, and -1 at his right one. */
    strap(axe: Axe, side: 1 | -1) {
      rig.root.updateWorldMatrix(true, true)
      rig.bones.Chest.getWorldPosition(axe.group.position)
      const lean = side * 0.62
      turn.setFromAxisAngle(new Vector3(0, 0, 1), -lean)
      // The first one looks out to the left, and the other is turned round.
      if (side < 0) turn.multiply(alongBack)
      axe.group.quaternion.copy(rig.root.quaternion).multiply(turn)
      const back = place.set(-Math.sin(lean) * 0.42, 0.06 - Math.cos(lean) * 0.42, side > 0 ? -0.2 : -0.25)
      axe.group.position.add(back.applyQuaternion(rig.root.quaternion))
      axe.group.visible = true
    },
    /** One flat hand in front of him: no, thank you. */
    refuse(amount: number, now: number) {
      rig.reach('ArmR', new Vector3(-0.2 + Math.sin(now * 9) * 0.05, 1.28, 0.36), new Vector3(-0.85, 0.8, 0), amount)
      rig.turnHand('ArmR', new Vector3(-0.1, 1, 0.1).normalize(), new Vector3(0, -0.1, 1).normalize(), amount)
    },
    /** One hand on his heart: this is the truth. */
    heart(amount: number) {
      rig.reach('ArmR', new Vector3(-0.1, 1.17, 0.2), new Vector3(-0.9, 0.75, 0.1), amount)
      rig.turnHand('ArmR', new Vector3(0.8, 0.6, 0.02).normalize(), new Vector3(0, 0, -1), amount)
    },
    /** Both arms up: hurrah! */
    cheer(amount: number, now: number) {
      for (const { arm, side } of SIDES) {
        rig.reach(arm, new Vector3(side * 0.5, 1.95 + Math.sin(now * 11 + side) * 0.03, 0.12), new Vector3(side * 1.2, 1.4, -0.1), amount)
      }
      face.openMouth(0.5 * amount, 0.8)
    },
    /** Hands beside his mouth. */
    call(amount: number, now: number, voice = 1) {
      rig.turnHead(0, -0.12 * amount)
      face.openMouth(amount * voice * (0.7 + Math.sin(now * 18) * 0.12))
      for (const { arm, side } of SIDES) {
        rig.reach(arm, new Vector3(side * 0.225, 1.42, 0.2), new Vector3(side * 1.2, 0.8, 0), amount)
        rig.turnHand(arm, new Vector3(-side * 0.12, 0.93, 0.34).normalize(), new Vector3(-side * 0.94, -0.12, 0).normalize(), amount)
      }
    },
    /** Oh no: both hands to his head. */
    worry(amount: number) {
      for (const { arm, side } of SIDES) {
        rig.reach(arm, new Vector3(side * 0.25, 1.6, 0.08), new Vector3(side * 1.4, 1.35, -0.1), amount)
        rig.turnHand(arm, new Vector3(-side * 0.35, 0.93, -0.1).normalize(), new Vector3(-side * 0.93, -0.35, 0).normalize(), amount)
      }
      rig.bend(0.12 * amount)
      rig.turnHead(0, 0.1 * amount)
    },
    /** Open hands in front: please, or thank you. */
    ask(amount: number, now: number) {
      for (const { arm, side } of SIDES) {
        rig.reach(arm, new Vector3(side * 0.26, 1.12 + Math.sin(now * 1.8 + side) * 0.015, 0.33), new Vector3(side * 0.8, 0.7, -0.1), amount)
        rig.turnHand(arm, new Vector3(side * 0.25, 0.15, 0.95).normalize(), new Vector3(0, 0.98, -0.18).normalize(), amount)
      }
    },
  }
}
export type Woodcutter = ReturnType<typeof makeWoodcutter>
