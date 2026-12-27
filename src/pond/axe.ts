import {
  AdditiveBlending, BufferAttribute, CanvasTexture, Color, DoubleSide, Group, Mesh, MeshLambertMaterial, MeshMatcapMaterial,
  Sprite, SpriteMaterial, SRGBColorSpace, type Material, type Texture,
} from 'three'
import type { Role } from '../look'
import { Builder, type Point } from '../world/builder'
import { withAir } from '../world/material'
import { softDot } from '../world/softDot'

export type AxeKind = 'gold' | 'silver' | 'old'

/** The handle goes up along y from its end at 0, and the sharp side looks along x. In metres. */
export const AXE = { length: 0.86, headAt: 0.76, grip: 0.3 }

const HEAD_ROWS: { x: number; low: number; high: number; thick: number }[] = [
  { x: -0.085, low: -0.05, high: 0.055, thick: 0.034 },
  { x: 0.045, low: -0.052, high: 0.058, thick: 0.036 },
  { x: 0.13, low: -0.075, high: 0.072, thick: 0.022 },
  { x: 0.215, low: -0.135, high: 0.108, thick: 0.009 },
]
/** The sharp edge is a bow. */
const EDGE = [[0.225, -0.165], [0.262, -0.1], [0.276, -0.015], [0.262, 0.07], [0.228, 0.135]]

/** The same axe for all three. Only what it is made of changes. */
function axeShape(isOld: boolean) {
  const b = new Builder()
  const handle: Role = isOld ? 'wood' : 'cutWood'
  // A handle with a small bend, thicker at its end.
  const bends = [0, 0.014, 0.02, 0.012, 0, 0]
  const thick = [0.031, 0.024, 0.021, 0.022, 0.024, 0.024]
  const sides = 7
  const at = (row: number, side: number): Point => {
    const angle = (side / sides) * Math.PI * 2
    return [Math.cos(angle) * thick[row] * 1.2 + bends[row], (row / 5) * AXE.length, Math.sin(angle) * thick[row]]
  }
  for (let row = 0; row < 5; row++) {
    for (let side = 0; side < sides; side++) {
      const shade = (side % 2 ? 0.92 : 1.08) * (isOld && row === 1 ? 0.85 : 1)
      b.quad([at(row, side + 1), at(row, side), at(row + 1, side), at(row + 1, side + 1)], handle, shade)
    }
  }
  for (const [row, y] of [[0, 0], [5, AXE.length]]) {
    for (let side = 0; side < sides; side++) {
      const corners: [Point, Point] = row ? [at(row, side + 1), at(row, side)] : [at(row, side), at(row, side + 1)]
      b.triangle([[bends[row], y, 0], ...corners], handle, 1.1)
    }
  }

  const metal: Role = 'oldIron'
  const y = AXE.headAt
  for (const side of [1, -1]) {
    const turned = (corners: Point[]): Point[] => (side > 0 ? corners : corners.toReversed())
    const cheek = (corners: Point[], role: Role, shade: number) => {
      const [first, ...others] = turned(corners)
      // One half is a little darker, so the metal looks beaten by hand.
      for (let i = 0; i < others.length - 1; i++) {
        b.triangle([first, others[i], others[i + 1]], i && role === 'rust' ? metal : role, shade * (i ? 1 : 0.95))
      }
    }
    for (let i = 0; i < HEAD_ROWS.length - 1; i++) {
      const [from, to] = [HEAD_ROWS[i], HEAD_ROWS[i + 1]]
      cheek(
        [
          [from.x, y + from.low, from.thick * side], [to.x, y + to.low, to.thick * side],
          [to.x, y + to.high, to.thick * side], [from.x, y + from.high, from.thick * side],
        ],
        isOld && i === 1 ? 'rust' : metal, [0.92, 1, 1.12][i],
      )
    }
    // Its sharp part is lighter, because it is rubbed on a stone.
    const last = HEAD_ROWS[3]
    const start = (k: number): Point => [last.x, y + last.low + (last.high - last.low) * k, last.thick * side]
    for (let i = 0; i < EDGE.length - 1; i++) {
      const [a, c] = [EDGE[i], EDGE[i + 1]].map(([x, up]): Point => [x, y + up, 0])
      cheek([start(i / 4), a, c, start((i + 1) / 4)], isOld ? 'stone' : metal, isOld ? 1.1 : 1.3)
    }
  }
  // The top, the bottom and the back.
  for (let i = 0; i < HEAD_ROWS.length - 1; i++) {
    const [from, to] = [HEAD_ROWS[i], HEAD_ROWS[i + 1]]
    const line = ({ x, thick: t }: typeof from, up: number): [Point, Point] => [[x, y + up, t], [x, y + up, -t]]
    const [[a, d], [c, e]] = [line(from, from.high), line(to, to.high)]
    b.quad([a, c, e, d], metal, 1.15)
    const [[f, g], [h, k]] = [line(from, from.low), line(to, to.low)]
    b.quad([g, k, h, f], metal, 0.7)
  }
  const { x, low, high, thick: t } = HEAD_ROWS[0]
  b.quad([[x, y + low, -t], [x, y + low, t], [x, y + high, t], [x, y + high, -t]], metal, 0.95)
  return b.build()
}

/** What a ball of shiny metal looks like. The shape borrows its light from here. */
function metalBall(dark: string, middle: string, bright: string, glint: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  const down = context.createLinearGradient(30, 0, 98, 128)
  down.addColorStop(0, bright)
  down.addColorStop(0.3, glint)
  down.addColorStop(0.46, middle)
  down.addColorStop(0.58, dark)
  down.addColorStop(0.72, middle)
  down.addColorStop(0.9, bright)
  down.addColorStop(1, middle)
  context.fillStyle = down
  context.fillRect(0, 0, 128, 128)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A star with four thin points. */
function starPicture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  context.translate(32, 32)
  context.fillStyle = '#fff'
  context.beginPath()
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    const out = i % 2 ? 4.5 : 31
    context.lineTo(Math.cos(angle) * out, Math.sin(angle) * out)
  }
  context.fill()
  return new CanvasTexture(canvas)
}
let star: Texture | undefined
export const starTexture = () => (star ??= starPicture())

const shiny = (kind: 'gold' | 'silver') =>
  new MeshMatcapMaterial({
    flatShading: true,
    matcap: kind === 'gold'
      ? metalBall('#b06a08', '#ffb71c', '#ffe066', '#fffbd0')
      : metalBall('#7488a0', '#c3d2de', '#eaf3f8', '#ffffff'),
  })

const GLOW = { gold: '#ffc23d', silver: '#cfeaff', old: '#fff0cf' }

/** One axe, in gold, in silver or old. Gold and silver shine and sparkle. */
export function makeAxe(kind: AxeKind) {
  const isOld = kind === 'old'
  const material: Material = isOld ? withAir(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), { rim: true }) : shiny(kind)
  const shape = axeShape(isOld)
  if (!isOld) {
    // The handle is a little darker than the head, so the two can be told apart.
    const colors = shape.getAttribute('color')
    const white = new Color('#ffffff')
    const handle = new Color(kind === 'gold' ? '#e0a043' : '#a9b4c6')
    const wood = new Float32Array(colors.count * 3)
    const position = shape.getAttribute('position')
    for (let i = 0; i < colors.count; i += 3) {
      const isHandle = [0, 1, 2].every((k) => Math.abs(position.getX(i + k)) < 0.052 && Math.abs(position.getZ(i + k)) < 0.0325)
      for (let k = 0; k < 3; k++) (isHandle ? handle : white).toArray(wood, (i + k) * 3)
    }
    shape.setAttribute('color', new BufferAttribute(wood, 3))
    ;(material as MeshMatcapMaterial).vertexColors = true
  }
  const mesh = new Mesh(shape, material)
  const group = new Group().add(mesh)

  const glow = new Sprite(
    new SpriteMaterial({ map: softDot(), color: GLOW[kind], transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, fog: false }),
  )
  glow.position.set(0.05, 0.5, 0)
  glow.scale.setScalar(1.5)
  glow.renderOrder = 4
  glow.visible = false
  const STARS: Point[] = [[0.24, 0.84, 0.03], [0.02, 0.8, 0.05], [0.26, 0.66, 0.03], [0.02, 0.36, 0.04], [0.14, 0.74, -0.03]]
  const stars = (isOld ? [] : STARS).map((at) => {
    const sprite = new Sprite(
      new SpriteMaterial({ map: starTexture(), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }),
    )
    sprite.position.set(...at)
    sprite.renderOrder = 7
    sprite.visible = false
    return sprite
  })
  group.add(glow, ...stars)
  group.visible = false

  return {
    kind,
    group,
    /** `shine` 0 is only the axe itself. */
    update(now: number, shine: number) {
      glow.material.opacity = shine * (isOld ? 0.08 : 0.17 + Math.sin(now * 2.2) * 0.05)
      glow.visible = shine > 0.01
      stars.forEach((sprite, i) => {
        const twinkle = Math.max(0, Math.sin(now * 1.9 + i * 2.4)) ** 5 * shine
        sprite.visible = twinkle > 0.03
        sprite.scale.setScalar(0.24 * twinkle)
        sprite.material.rotation = now * 0.5 + i
      })
    },
  }
}
export type Axe = ReturnType<typeof makeAxe>
