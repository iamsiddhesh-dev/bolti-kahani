import { Vector3, type PerspectiveCamera } from 'three'
import { easeInOut, easeOut, lerp } from '../math'
import type { Point } from '../world/builder'
import { heightAt } from '../world/ground'

/** Where the camera is and what it looks at. */
export type Frame = { from: Vector3; at: Vector3; fov: number }
export const frame = (from: Point, at: Point, fov: number): Frame => ({
  from: new Vector3(...from),
  at: new Vector3(...at),
  fov,
})

export type Shot = Frame & {
  /** How much the camera shakes, in metres. */
  shake: number
  /** Moves the picture up, as a part of the screen height, to make room for the words below. */
  raise: number
  /** How wide the view must stay, so a tall phone doesn't cut people off. */
  width: number
}

/** Moves from one frame to another. `k` goes from 0 to 1. */
export function glide(shot: Shot, k: number, start: Frame, end: Frame, ease = easeInOut) {
  const eased = ease(Math.min(1, Math.max(0, k)))
  shot.from.lerpVectors(start.from, end.from, eased)
  shot.at.lerpVectors(start.at, end.at, eased)
  shot.fov = lerp(start.fov, end.fov, eased)
}

/** One camera move of a scene. It ends at `until`, and the next one starts there. */
export type Move = {
  until: number
  from: Frame
  to: Frame
  raise?: number
  width?: number
  ease?: (k: number) => number
}

export function followMoves(shot: Shot, moves: Move[], t: number) {
  const found = moves.findIndex(({ until }) => t < until)
  const i = found < 0 ? moves.length - 1 : found
  const { until, from, to, raise = 0.04, width = 0.72, ease = easeOut } = moves[i]
  const start = i > 0 ? moves[i - 1].until : 0
  glide(shot, (t - start) / (until - start), from, to, ease)
  Object.assign(shot, { raise, width, shake: 0 })
}

const LOWEST = 0.45

export function aimCamera(camera: PerspectiveCamera, shot: Shot, now: number, width: number, height: number) {
  const { position } = camera
  position.copy(shot.from)
  // A little sway, like a camera held by a person.
  position.x += Math.sin(now * 0.9) * 0.012 + Math.sin(now * 31) * shot.shake * 0.5
  position.y += Math.sin(now * 1.3) * 0.01 + Math.sin(now * 37 + 1) * shot.shake
  position.y = Math.max(position.y, heightAt(position.x, position.z) + LOWEST)
  camera.lookAt(shot.at)

  const aspect = width / height
  const halfView = Math.tan((shot.fov * Math.PI) / 360) * Math.max(1, shot.width / aspect)
  camera.fov = (Math.atan(halfView) * 360) / Math.PI
  camera.aspect = aspect
  camera.setViewOffset(width, height, 0, height * shot.raise, width, height)
}
