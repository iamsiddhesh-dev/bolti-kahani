import { Color, MeshLambertMaterial, Vector3, type Camera, type Material } from 'three'
import { light } from '../look'

const sunDirection = new Vector3(...light.sun.direction).normalize()

/** Values every material shares: time, sun and haze. */
export const air = {
  uTime: { value: 0 },
  uSunView: { value: new Vector3(0, 1, 0) },
  uFogSun: { value: new Color(light.haze.nearSun).convertLinearToSRGB() },
  uCloud: { value: light.cloudShade },
  uRim: { value: new Color(light.rim.color).multiplyScalar(light.rim.power) },
}

export function updateAir(time: number, camera: Camera) {
  air.uTime.value = time
  air.uSunView.value.copy(sunDirection).transformDirection(camera.matrixWorldInverse)
}

const SWAY = `
  vec4 anchor = modelMatrix *
  #ifdef USE_INSTANCING
    instanceMatrix *
  #endif
    vec4(position, 1.);
  float gust = sin(uTime * .7 + anchor.x * .06) * .5 + .8;
  vec2 sway = vec2(sin(uTime * 1.7 + anchor.x * .5 + anchor.z * .3), cos(uTime * 1.3 + anchor.z * .6));
  sway *= wind * gust * .13;
  transformed.xz += sway;
  transformed.y -= abs(sway.x) * .25;`

const WORLD_POSITION = `
  vec4 worldPoint = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    worldPoint = instanceMatrix * worldPoint;
  #endif
  vWorld = (modelMatrix * worldPoint).xyz;`

const CLOUD_SHADOWS = `
  vec2 cloudAt = vWorld.xz * .045 + vec2(uTime * .035, uTime * .012);
  float cloud = sin(cloudAt.x * 1.3 + sin(cloudAt.y * 1.7)) * sin(cloudAt.y * 1.1 + sin(cloudAt.x * .9 + 2.));
  outgoingLight *= 1. - uCloud * smoothstep(.12, .42, cloud);`

const RIM_LIGHT = `
  float edge = 1. - max(dot(normalize(vViewPosition), normal), 0.);
  float facingSun = max(dot(normal, uSunView), 0.);
  outgoingLight += uRim * diffuseColor.rgb * pow(edge, 2.5) * (.35 + .65 * facingSun) * 2.2;`

const HAZE = `
  #ifdef USE_FOG
    float haze = smoothstep(fogNear, fogFar, vFogDepth);
    float toSun = pow(max(dot(normalize(-vViewPosition), uSunView), 0.), 5.);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uFogSun, toSun), haze);
  #endif`

type AirOptions = {
  /** Sways. The mesh needs a `wind` attribute. */
  wind?: boolean
  /** A bright edge where the sun is behind. */
  rim?: boolean
  /** Shadows of clouds drift over it. */
  clouds?: boolean
  /** Lit as if facing up, so grass matches the ground. */
  faceUp?: boolean
}

/** Adds wind, haze and sunlight tricks to a normal three.js material. */
export function withAir<T extends Material>(material: T, options: AirOptions = {}): T {
  const { wind, rim, clouds, faceUp } = options
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec3 vWorld;
        ${wind ? 'attribute float wind;' : ''}`,
      )
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind ? SWAY : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${WORLD_POSITION}`)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime, uCloud;
        uniform vec3 uSunView, uFogSun, uRim;
        varying vec3 vWorld;`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        faceUp
          ? 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'
          : '#include <normal_fragment_begin>',
      )
      .replace(
        '#include <opaque_fragment>',
        `${clouds ? CLOUD_SHADOWS : ''}\n${rim ? RIM_LIGHT : ''}\n#include <opaque_fragment>`,
      )
      .replace('#include <fog_fragment>', HAZE)
  }
  material.customProgramCacheKey = () => JSON.stringify({ wind, rim, clouds, faceUp })
  return material
}

export const materials = {
  solid: withAir(new MeshLambertMaterial({ vertexColors: true }), { clouds: true }),
  leaf: withAir(new MeshLambertMaterial({ vertexColors: true }), { wind: true, clouds: true }),
  // The same as solid. Sharing one with the hills makes three.js rebuild shader settings every frame.
  flock: withAir(new MeshLambertMaterial({ vertexColors: true }), { clouds: true }),
}
