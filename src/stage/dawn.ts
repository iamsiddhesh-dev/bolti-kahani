import { Color, type Fog, type Scene, type WebGLRenderer } from 'three'
import { evening, light } from '../look'
import { useGame } from '../store'
import type { SkyDome } from '../world/sky'

const skyColor = (hex: string) => new Color(hex).convertLinearToSRGB()
const PARTS = ['top', 'middle', 'low', 'glow'] as const
const EVENING_SKY = PARTS.map((part) => skyColor(evening.sky[part]))
const DAY_SKY = PARTS.map((part) => skyColor(light.sky[part]))
const EVENING_HAZE = new Color(evening.haze)
const DAY_HAZE = new Color(light.haze.color)

const isEvening = () => useGame.getState().page === 'open'

/** It is evening until the very first tap. Then the sun comes up, once. */
export function makeDawn(gl: WebGLRenderer, scene: Scene, dome: SkyDome) {
  /** 0 is evening, 1 is day. */
  let day = isEvening() ? 0 : 1
  let shown = 1 // the village is made in daylight

  return function rise(dt: number) {
    const to = isEvening() ? 0 : 1
    day += (to - day) * (1 - Math.exp(-dt * 1.4))
    if (Math.abs(to - day) < 0.005) day = to
    if (day === shown) return // colours only change while the sun moves
    shown = day
    gl.toneMappingExposure = evening.exposure + (1 - evening.exposure) * day
    PARTS.forEach((part, i) => dome.material.uniforms[part].value.lerpColors(EVENING_SKY[i], DAY_SKY[i], day))
    ;(scene.fog as Fog).color.lerpColors(EVENING_HAZE, DAY_HAZE, day)
  }
}
