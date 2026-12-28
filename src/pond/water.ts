import { BufferAttribute, BufferGeometry, Color, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three'
import { light } from '../look'
import { noise } from '../math'
import { POND } from '../world/ground'
import { air } from '../world/material'
import { shoreAt, WATER } from './shore'

const CELL = 0.42
const REACH = 6.6
const MOST_RINGS = 4

/** Small flat triangles. Each corner knows how deep the water is there. */
function surface() {
  const positions: number[] = []
  const depths: number[] = []
  const facets: number[] = []
  const point = (i: number, j: number) => {
    const x = (i + (j % 2) * 0.5 + (noise(i * 1.7, j * 2.3) - 0.5) * 0.5) * CELL
    const z = (j + (noise(i * 2.1 + 20, j * 1.3) - 0.5) * 0.5) * CELL
    return [x, z]
  }
  const triangle = (...corners: number[][]) => {
    if (corners.every(([x, z]) => Math.hypot(x, z) > REACH)) return
    const facet = noise(corners[0][0] * 7.3 + corners[1][0] * 3, corners[2][1] * 7.7)
    for (const [x, z] of corners) {
      positions.push(x, 0, z)
      depths.push(WATER - shoreAt(POND.x + x, POND.z + z))
      facets.push(facet)
    }
  }
  const half = Math.ceil(REACH / CELL)
  for (let j = -half; j < half; j++) {
    for (let i = -half; i < half; i++) {
      const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)]
      if (j % 2) {
        triangle(a, c, d)
        triangle(a, d, b)
      } else {
        triangle(a, c, b)
        triangle(b, c, d)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('depth', new BufferAttribute(new Float32Array(depths), 1))
  geometry.setAttribute('facet', new BufferAttribute(new Float32Array(facets), 1))
  return geometry
}

const vertexShader = /* glsl */ `
  attribute float depth, facet;
  uniform float uTime;
  varying float vDepth, vFacet;
  varying vec3 vPlace;
  void main() {
    vDepth = depth;
    vFacet = facet;
    vPlace = (modelMatrix * vec4(position, 1.)).xyz;
    float open = smoothstep(.05, .4, depth);
    vPlace.y += open * .016 * (sin(uTime * 1.3 + vPlace.x * 1.9 + vPlace.z) + sin(uTime * 1.7 - vPlace.z * 2.3));
    gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.);
  }`

const fragmentShader = /* glsl */ `
  uniform float uTime, uGlow;
  uniform vec3 uShallow, uDeep, uSky, uGold, uFoam, uShine, uGlowAt;
  uniform vec4 uRings[${MOST_RINGS}];
  varying float vDepth, vFacet;
  varying vec3 vPlace;

  void main() {
    vec3 toEye = normalize(cameraPosition - vPlace);
    vec3 color = mix(uShallow, uDeep, smoothstep(.03, .42, vDepth));

    // Every facet leans a little its own way, so each one shows another bit of the sky.
    float lean = sin(uTime * .9 + vFacet * 40.) * .5 + sin(uTime * .37 + vFacet * 91.) * .5;
    float sky = pow(1. - max(toEye.y, 0.), 2.6);
    color = mix(color, uSky, clamp(sky * (.62 + lean * .3), 0., .8));
    color *= .97 + .07 * lean;
    color += uGold * .6 * smoothstep(.93, 1., sin(uTime * 1.1 + vFacet * 173.)) * sky;

    float foam = 0.;
    for (int i = 0; i < ${MOST_RINGS}; i++) {
      vec4 ring = uRings[i];
      float age = ring.z, out_ = distance(vPlace.xz, ring.xy);
      if (ring.w <= 0. || age < 0.) continue;
      for (int k = 0; k < 3; k++) {
        float at = (age - float(k) * .34) * .95;
        if (at <= 0.) continue;
        float width = .035 + at * .022;
        float line = 1. - smoothstep(0., width, abs(out_ - at));
        foam = max(foam, line * ring.w * exp(-at * .85) * (1. - float(k) * .2));
      }
    }
    // A thin moving line of foam along the bank.
    float edge = .045 + .022 * sin(uTime * 1.2 + vPlace.x * 2.1) + .015 * sin(uTime * .8 + vPlace.z * 3.);
    foam = max(foam, (1. - smoothstep(edge, edge + .03, vDepth)) * .75);
    color = mix(color, uFoam, clamp(foam, 0., 1.) * .85);

    float far = distance(vPlace.xz, uGlowAt.xz);
    color += uShine * uGlow * (exp(-far * far * .55) * (.3 + .1 * lean));

    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** The water up close. The rings go out from where something touches it, and it can shine. */
export function makeWater() {
  const rings = Array.from({ length: MOST_RINGS }, () => new Vector4(0, 0, -1, 0))
  const glowAt = new Vector3()
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: air.uTime,
      uShallow: { value: new Color('#7fcdb4') },
      uDeep: { value: new Color('#17758c') },
      uSky: { value: new Color('#c4e9d6') },
      uGold: { value: new Color(light.sky.low) },
      uFoam: { value: new Color('#fdf6e4') },
      uShine: { value: new Color('#9ff5e2') },
      uGlowAt: { value: glowAt },
      uGlow: { value: 0 },
      uRings: { value: rings },
    },
  })
  const mesh = new Mesh(surface(), material)
  mesh.position.set(POND.x, WATER, POND.z)
  mesh.frustumCulled = false

  return {
    mesh,
    /** One of a few places where rings start. `age` is in seconds, and `power` 0 is no rings. */
    ring(i: number, x: number, z: number, age: number, power = 1) {
      rings[i].set(x, z, age, power)
    },
    /** Light from under the water. */
    glow(x: number, z: number, power: number) {
      glowAt.set(x, WATER, z)
      material.uniforms.uGlow.value = power
    },
    calm() {
      for (const ring of rings) ring.w = 0
      material.uniforms.uGlow.value = 0
    },
  }
}
export type Water = ReturnType<typeof makeWater>
