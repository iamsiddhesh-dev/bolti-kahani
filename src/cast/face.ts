import {
  Box3, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  Ray, TorusGeometry, Vector3,
} from 'three'
import { SLOTS } from './people'
import type { Rig } from './rig'

const flat = (color: string) => new MeshBasicMaterial({ color, side: DoubleSide })

/** A mouth that opens and eyes that shut. They sit on top of the smile and eyes drawn on the model. */
export class Face {
  private mouth = new Group()
  private mouthWidth: number
  private eyelids: Group[] = []

  constructor(rig: Rig) {
    const drawn = new Box3().setFromPoints(pointsOf(rig, 'skinDark'))
    // A man whose moustache hides his smile has none in the model.
    const smile = drawn.isEmpty() ? underMoustache(rig) : drawn
    this.mouthWidth = (smile.max.x - smile.min.x) / 2
    const top = smile.max.y + this.mouthWidth * 0.12
    const mouthArea = new Box3(
      new Vector3(smile.min.x, top - this.mouthWidth, -Infinity),
      new Vector3(smile.max.x, top, Infinity),
    )
    this.layMouth((smile.min.x + smile.max.x) / 2, top, measureSkin(rig, mouthArea))
    const skin = new MeshLambertMaterial({ color: rig.person.colors.skin })
    this.eyelids = findEyes(rig).map((eye) => makeEyelid(eye, skin))
    rig.bones.Head.add(this.mouth, ...this.eyelids)
    this.openMouth(0)
    this.shutEyes(false)
  }

  /** 0 is shut and 1 is a shout. `grin` makes it wider. */
  openMouth(amount: number, grin = 0) {
    const width = this.mouthWidth
    this.mouth.visible = amount > 0.05
    this.mouth.scale.set(width * (0.62 + grin * 0.5), width * (0.15 + amount * 0.72), width)
  }

  shutEyes(shut: boolean) {
    for (const eyelid of this.eyelids) eyelid.visible = shut
  }

  /** Bends and tilts the mouth like the skin behind it, so it doesn't hang in the air when seen from the side. */
  private layMouth(x: number, y: number, skinAt: (x: number, y: number) => number) {
    const width = this.mouthWidth
    // Start a little lower, because the tip of the nose can be over the mouth.
    const [start, side, down] = [y - width * 0.3, width * 0.8, width * 0.6]
    const lip = skinAt(x, start)
    const slope = (lip - skinAt(x, start - down)) / down
    const bend = Math.max(0, lip - (skinAt(x - side, start) + skinAt(x + side, start)) / 2) / side ** 2
    const middle = lip + slope * (y - start)
    // The lips come out further than that, and the mouth must be in front of them too.
    let out = 0
    for (const across of [-0.8, -0.4, 0, 0.4, 0.8]) {
      for (const low of [0.3, 0.45, 0.6, 0.75, 0.9]) {
        const laid = middle - low * width * slope - bend * (across * width) ** 2
        out = Math.max(out, skinAt(x + across * width, y - low * width) - laid)
      }
    }
    this.mouth.add(...mouthParts(bend * width))
    this.mouth.position.set(x, y, middle + out + width * 0.08) // in front of the drawn smile
    this.mouth.rotation.x = Math.atan(slope)
  }
}

/** All points of one colour, in the head's own space. */
export function pointsOf({ mesh, bones }: Rig, slot: (typeof SLOTS)[number]) {
  const slots = mesh.geometry.getAttribute('_slot')
  const position = mesh.geometry.getAttribute('position')
  const toHead = mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bones.Head)]
  const points: Vector3[] = []
  for (let i = 0; i < slots.count; i++) {
    if (SLOTS[slots.getX(i)] === slot) points.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(toHead))
  }
  return points
}

/** Where the mouth is of a man whose moustache covers it. */
function underMoustache(rig: Rig) {
  const eyes = new Box3().setFromPoints(pointsOf(rig, 'eye'))
  const wide = eyes.max.x - eyes.min.x
  const inFront = ({ x, y, z }: Vector3) => y < eyes.min.y && Math.abs(x) < wide * 0.7 && z > eyes.min.z - wide * 0.25
  const { min, max } = new Box3().setFromPoints(pointsOf(rig, 'hair').filter(inFront))
  const half = wide * 0.32
  const y = min.y + (max.y - min.y) * 0.08
  return new Box3(new Vector3(-half, y, min.z), new Vector3(half, y, max.z))
}

/** Tells how far forward the skin is at a spot in the area, in the head's own space. */
function measureSkin({ mesh, bones }: Rig, area: Box3) {
  const slots = mesh.geometry.getAttribute('_slot')
  const position = mesh.geometry.getAttribute('position')
  const index = mesh.geometry.index!
  const toHead = mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bones.Head)]
  const corner = (i: number) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(toHead)
  const triangles: Vector3[][] = []
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (corners.some((at) => SLOTS[slots.getX(at)] !== 'skin')) continue
    const triangle = corners.map(corner)
    if (new Box3().setFromPoints(triangle).intersectsBox(area)) triangles.push(triangle)
  }
  const far = new Box3().setFromPoints(triangles.flat()).max.z + 1
  const ray = new Ray(new Vector3(), new Vector3(0, 0, -1))
  const hit = new Vector3()
  return (x: number, y: number) => {
    ray.origin.set(x, y, far)
    let front = -Infinity
    for (const [a, b, c] of triangles) if (ray.intersectTriangle(a, b, c, false, hit)) front = Math.max(front, hit.z)
    return front
  }
}

type Eye = { center: Vector3; size: Vector3; turn: number }

/** Finds both eyes by their colours. Each one is turned a little to its side, like the cheek it is on. */
function findEyes(rig: Rig): Eye[] {
  const pupils = pointsOf(rig, 'eye')
  const whites = pointsOf(rig, 'white')
  return [1, -1].map((side) => {
    const isThisSide = ({ x }: Vector3) => x * side > 0
    const pupil = new Box3().setFromPoints(pupils.filter(isThisSide))
    // White that is further away is a cap.
    const nearby = pupil.getSize(new Vector3()).length() / 2
    const points = whites.filter((point) => isThisSide(point) && pupil.distanceToPoint(point) < nearby)
    const center = new Box3().setFromPoints(points).getCenter(new Vector3())
    let [wide, deep, both] = [0, 0, 0]
    for (const point of points) {
      const { x, z } = point.sub(center)
      wide += x * x
      deep += z * z
      both += x * z
    }
    const turn = -Math.atan2(2 * both, wide - deep) / 2
    const upright = new Vector3(0, 1, 0)
    const size = new Box3().setFromPoints(points.map((point) => point.applyAxisAngle(upright, -turn))).getSize(new Vector3())
    return { center, size, turn }
  })
}

/** A flat shape from side to side between two lines, bent back at its ends. */
function bentShape(half: number, top: (x: number) => number, bottom: (x: number) => number, bend: number, lift = 0) {
  const steps = 12
  const points: number[] = []
  const index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const x = -Math.cos((i / steps) * Math.PI) // from -1 to 1, closer together at the ends
    const z = lift - bend * (x * half) ** 2
    points.push(x * half, top(x), z, x * half, bottom(x), z)
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(points, 3))
  return shape.setIndex(index)
}

function mouthParts(bend: number) {
  const round = (x: number) => Math.sqrt(Math.max(0, 1 - x * x))
  const inside = new Mesh(bentShape(1, () => 0, (x) => -1.25 * round(x), bend), flat('#5b1620'))
  const teeth = new Mesh(bentShape(0.775, () => 0, () => -0.24, bend, 0.05), flat('#fffaf0'))
  const tongue = new Mesh(bentShape(0.6, (x) => 0.36 * round(x) - 0.8, (x) => -0.36 * round(x) - 0.8, bend, 0.04), flat('#f0787c'))
  teeth.renderOrder = tongue.renderOrder = 1
  return [inside, teeth, tongue]
}

function makeEyelid({ center, size, turn }: Eye, skin: MeshLambertMaterial) {
  const radius = size.x / 2
  const [wide, high, deep] = [radius * 1.2, size.y * 0.6, size.z * 0.86]
  const lid = new Mesh(new IcosahedronGeometry(1, 2), skin)
  lid.scale.set(wide, high, deep)
  // The lashes go round the lid.
  const arc = new TorusGeometry(radius * 0.78, radius * 0.17, 4, 10, Math.PI).translate(0, -radius * 0.3, 0)
  const points = arc.getAttribute('position')
  for (let i = 0; i < points.count; i++) {
    const [x, y] = [points.getX(i) / wide, points.getY(i) / high]
    points.setZ(i, points.getZ(i) * 0.5 + deep * Math.sqrt(Math.max(0, 1 - x * x - y * y)))
  }
  const eyelid = new Group()
  eyelid.add(lid, new Mesh(arc, flat('#24161a')))
  eyelid.position.copy(center)
  eyelid.rotation.y = turn
  return eyelid
}
