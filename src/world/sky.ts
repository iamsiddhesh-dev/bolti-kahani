import {
  BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, Vector3, type Camera,
} from 'three'
import { light } from '../look'
import { clamp } from '../math'
import { Builder } from './builder'
import { heightAt } from './ground'
import { air } from './material'
import { CHIMNEYS } from './places'
import { landRandom } from './random'
import { softDot } from './softDot'

const { between } = landRandom
const matrix = new Matrix4()
const position = new Vector3()
const size = new Vector3()

export type SkyDome = ReturnType<typeof makeSkyDome>
export function makeSkyDome() {
  const color = (hex: string) => ({ value: new Color(hex).convertLinearToSRGB() })
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      top: color(light.sky.top),
      middle: color(light.sky.middle),
      low: color(light.sky.low),
      glow: color(light.sky.glow),
      sun: { value: new Vector3(...light.sun.direction).normalize() },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 top, middle, low, glow, sun;
      void main() {
        vec3 look = normalize(direction);
        float height = max(look.y, 0.);
        vec3 color = mix(low, middle, smoothstep(0., .22, height));
        color = mix(color, top, smoothstep(.16, .75, height));
        float toSun = max(dot(look, sun), 0.);
        color = mix(color, glow, pow(toSun, 6.) * .45 + pow(toSun, 60.) * .5);
        color = mix(color, vec3(1., .99, .94), smoothstep(.9975, .9983, toSun));
        gl_FragColor = vec4(color, 1.);
      }`,
  })
  const dome = new Mesh(new SphereGeometry(420, 24, 16), material)
  dome.renderOrder = -10
  dome.frustumCulled = false
  return dome
}

export function makeClouds() {
  const builder = new Builder()
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * 6.28 + between(-0.15, 0.15)
    const distance = between(150, 235)
    const height = between(52, 100)
    const scale = between(7, 13)
    for (let puff = 0; puff < 6; puff++) {
      const fromMiddle = puff - 2.5
      const along = fromMiddle * scale * 0.85
      builder.blob(
        [
          Math.cos(angle) * distance + Math.sin(angle) * along,
          height + (puff % 2) * scale * 0.28 - Math.abs(fromMiddle) * scale * 0.12,
          Math.sin(angle) * distance - Math.cos(angle) * along,
        ],
        [scale * between(0.75, 1.1), scale * between(0.4, 0.62), scale * 0.7],
        'cloud',
        { rough: 0.08, shade: [0.82, 1.06], jitter: 0.015 },
      )
    }
  }
  const material = new MeshLambertMaterial({
    vertexColors: true,
    fog: false,
    transparent: true,
    opacity: 0.95,
    emissive: '#ffffff',
    emissiveIntensity: 0.42,
  })
  const mesh = new Mesh(builder.build(), material)
  mesh.frustumCulled = false
  return { mesh, update: (time: number) => void (mesh.rotation.y = time * 0.0022) }
}

/** Morning fires in three houses. */
export function makeSmoke() {
  const count = 24
  const material = new MeshBasicMaterial({
    color: '#fff3e2',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    map: softDot(),
  })
  const mesh = new InstancedMesh(new PlaneGeometry(2, 2), material, count)
  mesh.frustumCulled = false
  const chimneys = CHIMNEYS.map(({ x, z }) => new Vector3(x + 0.8, heightAt(x, z) + 4.9, z))

  const update = (time: number, camera: Camera) => {
    for (let i = 0; i < count; i++) {
      const age = (time * 0.07 + i / (count / chimneys.length)) % 1
      const chimney = chimneys[i % chimneys.length]
      position.set(
        chimney.x + age * age * 2.6 + Math.sin(time * 0.6 + i) * 0.12,
        chimney.y + age * 4.4,
        chimney.z + age * 0.7,
      )
      size.setScalar((0.18 + age * 0.85) * 1.5 * clamp((1 - age) * 2.5))
      mesh.setMatrixAt(i, matrix.compose(position, camera.quaternion, size))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}

/** Nine birds circle over the fields. Two triangles each, and the shader flaps them. */
export function makeBirds() {
  const count = 9
  const shape = new BufferGeometry()
  const wings = [0, 0, -0.16, 0, 0, 0.22, 0.85, 0, 0.05, 0, 0, 0.22, 0, 0, -0.16, -0.85, 0, 0.05]
  shape.setAttribute('position', new BufferAttribute(new Float32Array(wings), 3))
  shape.setAttribute('wingTip', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1]), 1))

  const material = new MeshBasicMaterial({ color: '#3b2b3f', side: DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = air.uTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float wingTip; uniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          transformed.y += wingTip * sin(uTime * 7. + instanceMatrix[3].x) * .42;
        #endif`,
      )
  }
  const mesh = new InstancedMesh(shape, material, count)
  mesh.frustumCulled = false

  const turn = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const update = (time: number) => {
    for (let i = 0; i < count; i++) {
      const angle = time * 0.09 + i * 0.09 + (i % 2) * 0.05
      const out = 30 + (i % 3) * 2.4
      position.set(Math.cos(angle) * out - 2, 19 + (i % 4) * 1.1 + Math.sin(time * 0.5 + i), Math.sin(angle) * out - 36)
      turn.setFromAxisAngle(up, -angle + Math.PI)
      mesh.setMatrixAt(i, matrix.compose(position, turn, size.setScalar(0.85)))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}
