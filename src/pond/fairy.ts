import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion,
  Sprite, SpriteMaterial, Vector3,
} from 'three'
import { Face } from '../cast/face'
import type { Person } from '../cast/people'
import { Rig } from '../cast/rig'
import { lerp, smooth } from '../math'
import { Builder, type Point } from '../world/builder'
import { softDot } from '../world/softDot'
import { starTexture, type Axe } from './axe'
import { cloth, measureHair } from './dress'
import { WATER } from './shore'

const FAIRY: Person = {
  kind: 'salwar', height: 1, width: 1.02, head: 1.52, holdsThin: true,
  colors: {
    top: '#22a7a0', trim: '#ffd25a', bottom: '#1f8f97', cloth: '#a8efe2', clothTrim: '#ffd25a', skin: '#cd9063',
    hair: '#173f56', feet: '#ffd25a',
  },
}
const FULL_TURN = Math.PI * 2
/** The water comes up to here on her, in metres above her feet. */
const WAIST = 0.93
const HIDDEN = 1.15

/** A crown of lotus petals with pearls. Its size is 1 across. */
function crownShape() {
  const b = new Builder()
  const petals = 9
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < petals; i++) {
      const angle = ((i + ring * 0.5) / petals) * FULL_TURN
      // Taller in front, like a crown.
      const front = 0.5 + 0.5 * Math.sin(angle)
      const height = (ring ? 0.2 : 0.25) + front * 0.13
      const lean = ring ? 0.17 : 0.04
      const point = (k: number, side: number, out: number): Point => {
        const r = 0.5 + lean * k * k + out
        return [Math.cos(angle) * r - Math.sin(angle) * side, k * height, Math.sin(angle) * r + Math.cos(angle) * side]
      }
      const role = ring ? 'lotus' : 'whiteCloth'
      // Round petals that end in a small point.
      const rows = [[0, 0.07], [0.35, 0.155], [0.7, 0.125], [1, 0]]
      for (let row = 0; row < 3; row++) {
        const [[k, wide], [next, nextWide]] = [rows[row], rows[row + 1]]
        for (const side of [1, -1]) {
          const shade = (at: number) => (side > 0 ? 0.86 : 0.76) + at * 0.42
          b.quad(
            [point(k, 0, 0), point(k, wide * side, 0.03), point(next, nextWide * side, 0.03), point(next, 0, 0)],
            role, [shade(k), shade(k), shade(next), shade(next)],
          )
        }
      }
    }
  }
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * FULL_TURN
    b.blob([Math.cos(angle) * 0.53, 0.01, Math.sin(angle) * 0.53], [0.055, 0.055, 0.055], i % 3 ? 'whiteCloth' : 'mustard', {
      detail: 1, rough: 0, shade: [0.95, 1.2],
    })
  }
  b.blob([0, 0.05, 0.56], [0.08, 0.1, 0.05], 'tealCloth', { detail: 1, rough: 0, shade: [0.9, 1.6] })
  return b.build()
}

/** The end of her tail, which comes out of the water behind her. */
function tailShape() {
  const b = new Builder()
  const stem: Point[] = [[0, -0.3, 0], [0, -0.02, 0.03], [0, 0.2, 0.02]]
  const wide = [0.12, 0.095, 0.045]
  for (let i = 0; i < 2; i++) {
    for (const side of [1, -1]) {
      const [low, high] = [stem[i], stem[i + 1]]
      const edge = (at: Point, k: number): Point => [at[0] + wide[k] * side, at[1], at[2] - 0.02]
      const front = (at: Point): Point => [at[0], at[1], at[2] + 0.05]
      b.quad([front(low), edge(low, i), edge(high, i + 1), front(high)], 'tealCloth', side > 0 ? 1 : 0.86)
    }
  }
  for (const side of [1, -1]) {
    const root: Point = [0, 0.17, 0.03]
    const edge: Point[] = [[0.05, 0.27, 0], [0.13, 0.42, -0.03], [0.27, 0.55, -0.07], [0.36, 0.5, -0.09], [0.34, 0.38, -0.05], [0.23, 0.25, 0], [0.1, 0.17, 0.02]]
      .map(([x, y, z]) => [x * side, y, z])
    for (let i = 0; i < edge.length - 1; i++) b.triangle([root, edge[i], edge[i + 1]], 'tealCloth', [0.95, i % 2 ? 1.5 : 1.25, i % 2 ? 1.2 : 1.55])
  }
  return b.build()
}

const SKIRT_PARTS = 26
const SKIRT_ROWS = 4

/** Water that is lifted round her waist, like the top of a dress. */
function makeSkirt() {
  const geometry = new BufferGeometry()
  const place = new Float32Array((SKIRT_PARTS + 1) * (SKIRT_ROWS + 1) * 3)
  const tint = new Float32Array((place.length / 3) * 4)
  const index: number[] = []
  const [low, high] = [new Color('#4fb3b8'), new Color('#c9f5ea')]
  const color = new Color()
  for (let row = 0; row <= SKIRT_ROWS; row++) {
    for (let part = 0; part <= SKIRT_PARTS; part++) {
      const i = row * (SKIRT_PARTS + 1) + part
      color.lerpColors(low, high, (row / SKIRT_ROWS) ** 1.6 * (part % 2 ? 1 : 0.72)).toArray(tint, i * 4)
      tint[i * 4 + 3] = Math.min(1, row * 0.5)
      if (row < SKIRT_ROWS && part < SKIRT_PARTS) index.push(i, i + 1, i + SKIRT_PARTS + 2, i, i + SKIRT_PARTS + 2, i + SKIRT_PARTS + 1)
    }
  }
  geometry.setAttribute('position', new BufferAttribute(place, 3))
  geometry.setAttribute('color', new BufferAttribute(tint, 4))
  geometry.setIndex(index)
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, opacity: 0.86 })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3

  /** `lift` 1 is calm. More than 1 is water that still falls off her. */
  function update(now: number, lift: number) {
    mesh.visible = lift > 0.02
    for (let row = 0; row <= SKIRT_ROWS; row++) {
      const k = row / SKIRT_ROWS
      for (let part = 0; part <= SKIRT_PARTS; part++) {
        const angle = (part / SKIRT_PARTS) * FULL_TURN
        const wave = Math.sin(angle * 5 + now * 1.6) * 0.5 + Math.sin(angle * 8 - now * 2.3) * 0.5
        const out = lerp(0.52, 0.27, k ** 0.55) + (part % 2 ? 0.012 : -0.012) + k * k * 0.05 * lift
        const up = k * (0.17 + 0.045 * wave * k) * lift
        const i = (row * (SKIRT_PARTS + 1) + part) * 3
        place[i] = Math.cos(angle) * out
        place[i + 1] = up - 0.015
        place[i + 2] = Math.sin(angle) * out * 0.86
      }
    }
    geometry.getAttribute('position').needsUpdate = true
  }
  return { mesh, update }
}

/** Where on the handle her left hand is. */
const HELD_AT = 0.57
const HANDS_APART = 0.32
/** How far the head of the axe is higher than its end, in radians. */
const SLANT = 0.68
const matrix = new Matrix4()
const turn = new Quaternion()
const spot = new Vector3()

/** The water fairy. She lives in the pond, and only comes up to her waist. */
export function makeFairy() {
  const rig = new Rig(FAIRY)
  const face = new Face(rig)

  const hair = measureHair(rig)
  const across = (hair.max.x - hair.min.x) * 0.9
  const crown = new Mesh(crownShape(), cloth)
  crown.scale.set(across, across, (hair.max.z - hair.min.z) * 0.92)
  crown.position.set((hair.min.x + hair.max.x) / 2, hair.max.y - across * 0.3, (hair.min.z + hair.max.z) / 2)
  crown.rotation.x = -0.16
  rig.bones.Head.add(crown)

  const tail = new Mesh(tailShape(), cloth)
  tail.scale.setScalar(0.86)
  const skirt = makeSkirt()
  const halo = new Sprite(
    new SpriteMaterial({ map: softDot(), color: '#a5f3e4', transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, fog: false }),
  )
  halo.renderOrder = -1
  const stars = Array.from({ length: 9 }, () => {
    const sprite = new Sprite(
      new SpriteMaterial({ map: starTexture(), color: '#fffbe0', transparent: true, depthWrite: false, fog: false, toneMapped: false }),
    )
    sprite.renderOrder = 6
    return sprite
  })
  const group = new Group().add(rig.root, tail, skirt.mesh, halo, ...stars)

  return {
    rig,
    face,
    group,
    /** Puts her in the water at x, z. `up` 0 is under water and 1 is all the way up. Call this before any pose. */
    place(x: number, z: number, facing: number, up: number, now: number, dt: number) {
      group.visible = up > 0.001
      const bob = Math.sin(now * 1.25) * 0.02 * up
      rig.root.position.set(x, WATER - WAIST - HIDDEN * (1 - up) + bob, z)
      rig.root.rotation.y = facing
      rig.play('Idle_Neutral', { speed: 0.8 })
      rig.update(dt)
      face.openMouth(0)
      face.shutEyes(now % 4.1 < 0.13)

      skirt.mesh.position.set(x, WATER, z)
      skirt.update(now, smooth(0.25, 0.9, up) * (1 + (1 - up) * 1.4))

      const behind = facing + 2.05 // over her left shoulder
      const flick = Math.sin(now * 1.1)
      tail.position.set(x + Math.sin(behind) * 0.56, WATER - 0.06 - 0.6 * (1 - smooth(0.6, 1, up)) + flick * 0.03, z + Math.cos(behind) * 0.56)
      tail.rotation.set(-0.12 + flick * 0.12, facing + Math.sin(now * 0.7) * 0.2, -0.12 + flick * 0.06)

      halo.position.set(x, WATER + 0.55 * up, z)
      halo.scale.set(2.5, 2.7, 1)
      halo.material.opacity = 0.13 * up
      stars.forEach((sprite, i) => {
        const round = now * 0.35 + (i / stars.length) * FULL_TURN
        const high = (i * 0.37 + now * 0.09) % 1
        sprite.position.set(x + Math.cos(round) * (0.62 + 0.18 * Math.sin(i * 5)), WATER + 0.1 + high * 1.15, z + Math.sin(round) * 0.62)
        sprite.scale.setScalar(0.13 * Math.max(0, Math.sin(now * 1.6 + i * 1.9)) ** 3 * up * Math.sin(high * Math.PI))
      })
    },
    /** One hand up, and it waves. */
    greet(amount: number, now: number) {
      const wave = Math.sin(now * 6.5)
      rig.reach('ArmR', new Vector3(-0.35 + wave * 0.06, 1.62, 0.2), new Vector3(-0.95, 0.95, 0), amount)
      rig.turnHand('ArmR', new Vector3(wave * 0.25 - 0.1, 1, 0.05).normalize(), new Vector3(0, -0.05, 1).normalize(), amount)
    },
    /** A finger to her chin, and she looks up. */
    wonder(amount: number) {
      rig.turnHead(0.14 * amount, -0.2 * amount)
      rig.reach('ArmR', new Vector3(-0.12, 1.41, 0.24), new Vector3(-0.5, 0.4, 0.1), amount)
      rig.turnHand('ArmR', new Vector3(0.5, 0.75, 0.15).normalize(), new Vector3(0.6, -0.25, -0.75).normalize(), amount)
    },
    /** Open hands: tell me. */
    invite(amount: number, now: number) {
      for (const [arm, side] of [['ArmL', 1], ['ArmR', -1]] as const) {
        rig.reach(arm, new Vector3(side * 0.3, 1.31 + Math.sin(now * 2.1 + side) * 0.02, 0.29), new Vector3(side * 0.75, 0.6, -0.3), amount)
        rig.turnHand(arm, new Vector3(side * 0.38, 0.36, 0.84).normalize(), new Vector3(side * -0.25, 0.85, 0.2).normalize(), amount)
      }
    },
    /** She holds an axe out in front of her on both hands, with its head on her left. `amount` 0 lets it go under the water. */
    offer(axe: Axe, amount: number, now: number) {
      axe.group.visible = amount > 0.01
      if (!axe.group.visible) return
      const { root } = rig
      const y = lerp(0.8, 1.33, amount) + Math.sin(now * 1.25 + 0.4) * 0.008
      const along = new Vector3(Math.cos(SLANT), Math.sin(SLANT), 0)

      // Both palms look up under the handle, and the fingers close round it.
      const fingers = new Vector3(0, 0.3, 1)
      fingers.addScaledVector(along, -fingers.dot(along)).normalize()
      const palm = new Vector3().crossVectors(fingers, along)
      const left = new Vector3(0.08, y, 0.26)
      // Each thumb is on the outside, so the right hand is the mirror picture of the left one.
      const thumbs = 2 * rig.inGrip.x * rig.bones.WristL.getWorldScale(spot).y
      const right = left.clone().addScaledVector(along, thumbs - HANDS_APART)
      rig.reach('ArmL', left, new Vector3(0.8, 0.7, -0.2), amount)
      rig.turnHand('ArmL', fingers, palm, amount)
      rig.grip(amount)
      rig.reach('ArmR', right, new Vector3(-0.8, 0.7, -0.2), amount)
      rig.turnHand('ArmR', fingers, palm, amount)
      rig.gripRight(amount)

      root.updateWorldMatrix(true, true)
      // Its flat side looks at the one she gives it to, and a little up.
      const front = new Vector3(0, 0.2, 1)
      front.addScaledVector(along, -front.dot(along)).normalize()
      turn.setFromRotationMatrix(matrix.makeBasis(new Vector3().crossVectors(along, front), along, front))
      axe.group.quaternion.copy(root.quaternion).multiply(turn)
      rig.bones.WristL.localToWorld(axe.group.position.copy(rig.inGrip))
      axe.group.position.sub(spot.set(0, HELD_AT, 0).applyQuaternion(axe.group.quaternion))
    },
  }
}
export type Fairy = ReturnType<typeof makeFairy>
