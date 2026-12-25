import { CanvasTexture } from 'three'

/** A soft round dot, used for smoke, dust and shadows under feet. */
export function softDot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  const fade = context.createRadialGradient(32, 32, 2, 32, 32, 31)
  fade.addColorStop(0, 'rgba(255, 255, 255, 1)')
  fade.addColorStop(0.55, 'rgba(255, 255, 255, .62)')
  fade.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = fade
  context.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}
