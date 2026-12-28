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
  /** The same for a laptop, so nobody stands there with half a face. */
  wide?: number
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
  wide?: number
  ease?: (k: number) => number
}

export function followMoves(shot: Shot, moves: Move[], t: number) {
  const found = moves.findIndex(({ until }) => t < until)
  const i = found < 0 ? moves.length - 1 : found
  const { until, from, to, raise = 0.04, width = 0.72, wide, ease = easeOut } = moves[i]
  const start = i > 0 ? moves[i - 1].until : 0
  glide(shot, (t - start) / (until - start), from, to, ease)
  Object.assign(shot, { raise, width, wide, shake: 0 })
}

const LOWEST = 0.45

/** The shots of the child's turn are raised at least this much. */
const TURN = 0.1
/** How much of the bottom the sheet with the mic takes then, in pixels, and the most of an upright phone. */
const SHEET = 290
const SHEET_ON_PHONE = 0.36
/** The garland hangs here on a laptop, so heads start below it. */
const GARLAND = 44
/** The same two on a phone held sideways, where the sheet is flat. */
const FLAT_SHEET = 168
const LOW_GARLAND = 56
/** Screens from here on are as wide as a laptop. A tablet is not. */
const LAPTOP = 1.6

/**
 * On a wide screen people stand between the garland and the sheet, as they do on an upright phone: the picture gets smaller
 * and moves. A phone held sideways only needs it in the turn of the child.
 */
export function fitScreen(raise: number, width: number, height: number) {
  const isFlat = height <= 480
  if (raise <= 0 || width <= height || (isFlat && raise < TURN)) return { size: 1, raise }
  const top = (isFlat ? LOW_GARLAND : GARLAND) / height
  const room = (1 - (isFlat ? FLAT_SHEET : SHEET) / height - top) / (1 - SHEET_ON_PHONE)
  const size = raise < TURN ? 1 : Math.min(1, Math.max(0.6, room))
  return { size, raise: raise * size + (1 - size) / 2 - top }
}

/** The fit on the screen now, and where the camera stood in the last frame. */
const held = { size: 1, raise: 0, from: new Vector3(), at: 0 }

/** Goes softly to the new fit while the camera glides. A cut to another place shows it at once. */
export function settle(goal: { size: number; raise: number }, from: Vector3, now: number) {
  const dt = now - held.at
  const isCut = dt <= 0 || dt > 0.5 || from.distanceTo(held.from) > Math.max(0.8, dt * 25)
  const k = isCut ? 1 : 1 - Math.exp(-dt * 5)
  held.size = lerp(held.size, goal.size, k)
  held.raise = lerp(held.raise, goal.raise, k)
  held.from.copy(from)
  held.at = now
  return held
}

export function aimCamera(camera: PerspectiveCamera, shot: Shot, now: number, width: number, height: number) {
  const { position } = camera
  position.copy(shot.from)
  // A little sway, like a camera held by a person.
  position.x += Math.sin(now * 0.9) * 0.012 + Math.sin(now * 31) * shot.shake * 0.5
  position.y += Math.sin(now * 1.3) * 0.01 + Math.sin(now * 37 + 1) * shot.shake
  position.y = Math.max(position.y, heightAt(position.x, position.z) + LOWEST)
  camera.lookAt(shot.at)

  const aspect = width / height
  const { size, raise } = settle(fitScreen(shot.raise, width, height), shot.from, now)
  const needed = aspect >= LAPTOP ? (shot.wide ?? shot.width) : shot.width
  const halfView = (Math.tan((shot.fov * Math.PI) / 360) * Math.max(1, needed / aspect)) / size
  camera.fov = (Math.atan(halfView) * 360) / Math.PI
  camera.aspect = aspect
  camera.setViewOffset(width, height, 0, height * raise, width, height)
}
