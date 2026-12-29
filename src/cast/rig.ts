import {
  AnimationMixer, BufferAttribute, Color, DoubleSide, Group, MathUtils, Matrix4, MeshLambertMaterial, Quaternion, Vector3,
  type AnimationAction, type AnimationClip, type Bone, type SkinnedMesh,
} from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { withAir } from '../world/material'
import { addGrip, ROUND_CUP, ROUND_THIN } from './grip'
import { PLAIN, SLOTS, type Kind, type Person } from './people'

type Clip =
  | 'Idle' | 'Idle_Neutral' | 'Run' | 'Walk' | 'Wave' | 'Interact'
  | 'HitRecieve' // spelled this way in the model file
  | 'Idle_2_HeadLow' | 'Gallop' // wolf only
export type Limb = 'ArmL' | 'ArmR' | 'LegL' | 'LegR'

type Model = { scene: Group; clips: AnimationClip[] }
const FILES: Record<Kind, 'men' | 'women' | 'wolf'> = {
  boy: 'men', elder: 'men', kurta: 'men', lungi: 'men', sari: 'women', salwar: 'women', wolf: 'wolf',
}
const models = new Map<string, Model>()

export async function loadModels() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const load = async (name: string) => {
    const file = await loader.loadAsync(`/${name}.glb`)
    models.set(name, { scene: file.scene, clips: file.animations })
  }
  await Promise.all([...new Set(Object.values(FILES))].map(load))
}

const makeMaterial = () =>
  withAir(new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }), { rim: true })
// People have a second shape for the hand and the wolf doesn't. Sharing one makes three.js rebuild shader settings.
const skin = makeMaterial()
const fur = makeMaterial()
/** In radians a second. */
const FASTEST_TURN = 9
/** In metres. Nobody goes this far in one frame, so they were moved behind a cut. */
const FARTHEST_STEP = 1.2
const X_AXIS = new Vector3(1, 0, 0)
const Y_AXIS = new Vector3(0, 1, 0)

/** One moving person or animal. Clips do most of it, and arms, legs and head can be posed on top. */
export class Rig {
  root = new Group()
  mesh: SkinnedMesh
  bones: Record<string, Bone> = {}
  /** The middle of what the left hand holds, in the wrist's space. */
  inGrip = new Vector3()
  /** The same for the right hand. */
  inRightGrip = new Vector3()
  /** Some of the men have a walking stick. Their right hand never lets it go. */
  private hasStick = false
  private mixer: AnimationMixer
  private actions = new Map<string, AnimationAction>()
  private playing = ''
  /** What the clips made of each bone in the last frame, before any posing. */
  private clipPose: { bone: Bone; position: Vector3; turn: Quaternion }[]
  private lastTurn = 0
  private lastPlace = new Vector3(Infinity)

  constructor(readonly person: Person) {
    const { kind, height = 1, width = 1.08, head = 1.32 } = person
    const model = models.get(FILES[kind])!
    const body = clone(model.scene)
    // One file holds several people. Keep this one.
    const meshes: SkinnedMesh[] = []
    body.traverse((node) => {
      if ((node as SkinnedMesh).isSkinnedMesh) meshes.push(node as SkinnedMesh)
      if ((node as Bone).isBone) this.bones[node.name] = node as Bone
    })
    this.mesh = meshes.find((mesh) => mesh.name === kind)!
    for (const mesh of meshes) if (mesh !== this.mesh) mesh.removeFromParent()
    this.dress()

    this.root.add(body)
    body.scale.set(height * width, height, height * width)
    this.bones.Head?.scale.setScalar(head)
    this.clipPose = Object.values(this.bones).map((bone) => ({
      bone,
      position: bone.position.clone(),
      turn: bone.quaternion.clone(),
    }))
    this.mixer = new AnimationMixer(body)
    for (const clip of model.clips) this.actions.set(clip.name, this.mixer.clipAction(clip))
  }

  private dress() {
    const geometry = this.mesh.geometry.clone()
    const slots = geometry.getAttribute('_slot')
    const palette = SLOTS.map((slot) => new Color(this.person.colors[slot] ?? PLAIN[slot]))
    const colors = new Float32Array(slots.count * 3)
    for (let i = 0; i < slots.count; i++) palette[slots.getX(i)].toArray(colors, i * 3)
    geometry.setAttribute('color', new BufferAttribute(colors, 3))
    this.mesh.geometry = geometry
    this.mesh.material = this.person.kind === 'wolf' ? fur : skin
    if (this.person.kind !== 'wolf') {
      const round = this.person.kind === 'boy' ? ROUND_THIN : ROUND_CUP
      this.inGrip = addGrip(this.mesh, 'L', round).held
      const right = addGrip(this.mesh, 'R', round)
      this.inRightGrip = right.held
      this.hasStick = right.hasStick
    }
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
  }

  /** Blends to a clip. Safe to call every frame. `offset` starts it part way, so people don't move as one. */
  play(name: Clip, { fade = 0.22, speed = 1, offset = 0 } = {}) {
    const next = this.actions.get(name)
    if (!next) throw new Error(`no clip called ${name}`)
    next.timeScale = speed
    if (this.playing === name) return
    // The mixer keeps the bones as they are now, and gives them back later. A posed hand would stay bent for good.
    this.unpose()
    const previous = this.actions.get(this.playing)
    next.reset().play()
    next.time = offset * next.getClip().duration
    if (previous) next.crossFadeFrom(previous, fade, false)
    this.playing = name
  }

  /** Call this after placing the root and before any posing below, because it starts again from the clip. */
  update(dt: number) {
    this.turnSmoothly(dt)
    this.grip(0)
    this.gripRight(this.hasStick ? 1 : 0)
    this.unpose()
    // The mixer leaves out bones that a clip holds still, so they must keep their last pose or they jump.
    this.mixer.update(dt)
    for (const { bone, position, turn } of this.clipPose) {
      position.copy(bone.position)
      turn.copy(bone.quaternion)
    }
  }

  /** Back to what the clips made of the bones. */
  private unpose() {
    for (const { bone, position, turn } of this.clipPose) {
      bone.position.copy(position)
      bone.quaternion.copy(turn)
    }
  }

  /** Nobody spins round in one frame. Someone who was moved to a new place just faces the new way. */
  private turnSmoothly(dt: number) {
    const { position, rotation } = this.root
    const wasMoved = this.lastPlace.distanceTo(position) > FARTHEST_STEP
    const most = wasMoved ? Infinity : FASTEST_TURN * dt
    const gap = MathUtils.euclideanModulo(rotation.y - this.lastTurn + Math.PI, Math.PI * 2) - Math.PI
    this.lastTurn += MathUtils.clamp(gap, -most, most)
    this.lastPlace.copy(position)
    rotation.y = this.lastTurn
  }

  /** Closes the left hand. 0 is open. */
  grip(amount: number) {
    if (this.mesh.morphTargetInfluences) this.mesh.morphTargetInfluences[0] = amount
  }
  gripRight(amount: number) {
    if (this.mesh.morphTargetInfluences) this.mesh.morphTargetInfluences[1] = amount
  }
  /** Moves one hand towards how far closed it should be. `side` 1 is the left hand. */
  curl(side: 1 | -1, goal: number, amount: number) {
    const closed = this.mesh.morphTargetInfluences
    const hand = side > 0 ? 0 : 1
    if (closed && !(side < 0 && this.hasStick)) closed[hand] = MathUtils.lerp(closed[hand], goal, amount)
  }

  turnHead(sideways: number, down = 0) {
    const head = this.bones.Head
    head.quaternion.multiply(new Quaternion().setFromAxisAngle(Y_AXIS, sideways))
    head.quaternion.multiply(new Quaternion().setFromAxisAngle(X_AXIS, down))
  }

  /** Leans forward from the waist. Below 0 leans back. */
  bend(amount: number) {
    this.bones.Abdomen.quaternion.multiply(new Quaternion().setFromAxisAngle(X_AXIS, amount))
  }

  /** Points the fingers and the palm two ways, in the person's own space. Call it after `reach`. */
  turnHand(limb: 'ArmL' | 'ArmR', fingers: Vector3, palm: Vector3, amount: number) {
    if (amount <= 0.001) return
    const wrist = this.bones['Wrist' + limb.at(-1)]
    // A hand's fingers point along y, and its palm looks along -z.
    const back = palm.clone().negate()
    const turn = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(fingers.clone().cross(back).normalize(), fingers, back),
    )
    this.root.updateWorldMatrix(true, true)
    const inWorld = this.root.getWorldQuaternion(new Quaternion()).multiply(turn)
    const parentInverse = wrist.parent!.getWorldQuaternion(new Quaternion()).invert()
    wrist.quaternion.slerp(parentInverse.multiply(inWorld), amount)
  }

  /**
   * Bends an arm or leg so its end touches a point. The knee or elbow points towards `bend`.
   * Both are in the person's own space. `amount` blends from the clip (0) to the pose (1).
   */
  reach(limb: Limb, target: Vector3, bend: Vector3, amount: number) {
    if (amount <= 0.001) return
    const side = limb.at(-1)
    const isLeg = limb.startsWith('Leg')
    const upper = this.bones[(isLeg ? 'UpperLeg' : 'UpperArm') + side]
    const lower = this.bones[(isLeg ? 'LowerLeg' : 'LowerArm') + side]
    const end = this.bones[(isLeg ? 'Foot' : 'Wrist') + side]

    this.root.updateWorldMatrix(true, true)
    const goal = target.clone().applyMatrix4(this.root.matrixWorld)
    const start = upper.getWorldPosition(new Vector3())
    const oldJoint = lower.getWorldPosition(new Vector3())
    const upperLength = start.distanceTo(oldJoint)
    const lowerLength = isLeg ? upperLength * 0.98 : oldJoint.distanceTo(end.getWorldPosition(new Vector3()))

    // Two sides of a triangle are fixed, so the law of cosines gives the elbow.
    const toGoal = goal.clone().sub(start)
    const distance = Math.min(toGoal.length(), (upperLength + lowerLength) * 0.999)
    toGoal.normalize()
    const cos = (upperLength ** 2 + distance ** 2 - lowerLength ** 2) / (2 * upperLength * distance)
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos))
    const outward = bend.clone().applyMatrix4(this.root.matrixWorld).sub(start)
    outward.addScaledVector(toGoal, -outward.dot(toGoal)).normalize()
    const joint = start
      .clone()
      .addScaledVector(toGoal, upperLength * cos)
      .addScaledVector(outward, upperLength * sin)

    aimBone(upper, oldJoint.sub(start), joint.sub(start), amount)
    this.root.updateWorldMatrix(true, true)
    const newJoint = lower.getWorldPosition(new Vector3())
    const lowerDirection = isLeg
      ? new Vector3(0, 1, 0).applyQuaternion(lower.getWorldQuaternion(new Quaternion()))
      : end.getWorldPosition(new Vector3()).sub(newJoint)
    aimBone(lower, lowerDirection, goal.clone().sub(newJoint), amount)
    // Feet are not joined to the leg bones in these models, so they are moved too.
    if (isLeg) end.position.lerp(end.parent!.worldToLocal(goal), amount)
  }
}

/** Turns a bone so that what pointed along `from` points along `to`, both in world space. */
function aimBone(bone: Bone, from: Vector3, to: Vector3, amount: number) {
  const swing = new Quaternion().setFromUnitVectors(from.normalize(), to.normalize())
  const parentInverse = bone.parent!.getWorldQuaternion(new Quaternion()).invert()
  const turned = bone.getWorldQuaternion(new Quaternion()).premultiply(swing).premultiply(parentInverse)
  bone.quaternion.slerp(turned, amount)
}
