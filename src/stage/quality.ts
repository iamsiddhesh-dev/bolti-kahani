import type { InstancedMesh, WebGLRenderer } from 'three'

// Draw fewer dots first, then fewer blades of grass.
const LEVELS = [
  { sharpness: 1.5, grass: 1 },
  { sharpness: 1.25, grass: 1 },
  { sharpness: 1, grass: 0.7 },
  { sharpness: 0.85, grass: 0.5 },
  { sharpness: 0.7, grass: 0.35 },
]
export const BEST_SHARPNESS = LEVELS[0].sharpness
const SLOW_FPS = 29
const SLOW_SECONDS = 2

/** On a slow phone, makes the picture a little simpler until it runs smoothly. */
export function makeQualityWatcher(gl: WebGLRenderer, grass: InstancedMesh) {
  const allGrass = grass.count
  let level = 0
  let frames = 0
  let seconds = 0
  let slowSeconds = 0

  return function watch(dt: number, size: { width: number; height: number }) {
    frames++
    seconds += dt
    if (seconds < 1) return
    const isSlow = frames / seconds < SLOW_FPS && !document.hidden
    slowSeconds = isSlow ? slowSeconds + 1 : 0
    frames = seconds = 0
    if (slowSeconds < SLOW_SECONDS || level === LEVELS.length - 1) return

    slowSeconds = 0
    level++
    grass.count = Math.round(allGrass * LEVELS[level].grass)
    gl.setPixelRatio(Math.min(devicePixelRatio, LEVELS[level].sharpness))
    gl.setSize(size.width, size.height, false)
  }
}
