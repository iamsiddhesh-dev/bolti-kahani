import {
  Box3, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry,
  Shape, ShapeGeometry, TorusGeometry, Vector3,
} from 'three'
import { SLOTS } from './people'
import type { Rig } from './rig'

const flat = (color: string) => new MeshBasicMaterial({ color, side: DoubleSide })

/** Part of an oval, filled in. */
function oval(radiusX: number, radiusY: number, from = 0, to = Math.PI * 2) {
  const shape = new Shape()
  const steps = 14
  for (let i = 0; i <= steps; i++) {
    const angle = from + ((to - from) * i) / steps
    const point = [Math.cos(angle) * radiusX, Math.sin(angle) * radiusY] as const
    if (i === 0) shape.moveTo(...point)
    else shape.lineTo(...point)
  }
  return new ShapeGeometry(shape)
}

/** A mouth that opens and eyes that shut. They sit on top of the smile and eyes drawn on the model. */
export class Face {
  private mouth = new Group()
  private mouthWidth: number
  private eyelids: Group[] = []

  /** A man whose moustache hides his smile has none in the model, so tell where his mouth is. */
  constructor(rig: Rig, mouthAt?: Box3) {
    const { smile: drawn, leftEye, rightEye } = findFeatures(rig)
    const smile = mouthAt ?? drawn
    this.mouthWidth = (smile.max.x - smile.min.x) / 2
    this.mouth.add(...mouthParts())
    this.mouth.position.set(
      (smile.min.x + smile.max.x) / 2,
      smile.max.y + this.mouthWidth * 0.12,
      smile.max.z + this.mouthWidth * 0.1,
    )
    this.mouth.rotation.x = 0.12
    const skin = new MeshLambertMaterial({ color: rig.person.colors.skin })
    this.eyelids = [leftEye, rightEye].map((eye) => makeEyelid(eye, skin))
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
}

/** Finds the smile and eyes by their colours, measured in the head's own space. White far from an eye is a turban. */
function findFeatures({ mesh, bones }: Rig) {
  const slots = mesh.geometry.getAttribute('_slot')
  const position = mesh.geometry.getAttribute('position')
  const toHead = mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bones.Head)]
  const [smile, leftEye, rightEye] = [new Box3(), new Box3(), new Box3()]
  const [leftPupil, rightPupil] = [new Box3(), new Box3()]
  const whites: Vector3[] = []
  for (let i = 0; i < slots.count; i++) {
    const slot = SLOTS[slots.getX(i)]
    if (slot !== 'skinDark' && slot !== 'white' && slot !== 'eye') continue
    const point = new Vector3().fromBufferAttribute(position, i).applyMatrix4(toHead)
    if (slot === 'skinDark') smile.expandByPoint(point)
    else if (slot === 'eye') (point.x > 0 ? leftPupil : rightPupil).expandByPoint(point)
    else whites.push(point)
  }
  for (const [eye, pupil] of [[leftEye, leftPupil], [rightEye, rightPupil]]) {
    const nearby = pupil.getSize(new Vector3()).length()
    for (const point of whites) {
      const isThisSide = point.x > 0 === (eye === leftEye)
      if (isThisSide && pupil.distanceToPoint(point) < nearby) eye.expandByPoint(point)
    }
  }
  return { smile, leftEye, rightEye }
}

function mouthParts() {
  const inside = new Mesh(oval(1, 1.25, Math.PI, Math.PI * 2), flat('#5b1620'))
  const teeth = new Mesh(new PlaneGeometry(1.55, 0.24).translate(0, -0.12, 0.05), flat('#fffaf0'))
  const tongueShape = oval(0.6, 0.5).translate(0, -1, 0).scale(1, 0.72, 1).translate(0, -0.08, 0.04)
  const tongue = new Mesh(tongueShape, flat('#f0787c'))
  teeth.renderOrder = tongue.renderOrder = 1
  return [inside, teeth, tongue]
}

function makeEyelid(eye: Box3, skin: MeshLambertMaterial) {
  const size = eye.getSize(new Vector3())
  const radius = size.x / 2
  const lid = new Mesh(new IcosahedronGeometry(1, 2), skin)
  lid.scale.set(radius * 1.2, size.y * 0.6, size.z * 0.68)
  const lashes = new Mesh(new TorusGeometry(radius * 0.78, radius * 0.17, 4, 10, Math.PI), flat('#24161a'))
  lashes.position.set(0, -radius * 0.3, size.z * 0.7)
  const eyelid = new Group()
  eyelid.add(lid, lashes)
  eye.getCenter(eyelid.position)
  return eyelid
}
