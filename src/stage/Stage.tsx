import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { NeutralToneMapping, PCFShadowMap, Vector3, type DirectionalLight, type PerspectiveCamera } from 'three'
import { Cast } from '../cast/Cast'
import { light } from '../look'
import { shootHome } from '../scenes/home/camera'
import { shootShout } from '../scenes/shout/camera'
import { playShoutSounds } from '../scenes/shout/sounds'
import { advanceClock, clock as shoutClock } from '../scenes/shout/timeline'
import { followVoice } from '../speech/voice'
import { useGame } from '../store'
import { buildWorld } from '../world/world'
import { BEST_SHARPNESS, makeQualityWatcher } from './quality'
import { aimCamera, type Shot } from './shot'

const MIDDLE = new Vector3(0, 2, -26)
const toSun = new Vector3(...light.sun.direction).normalize()
const sunPosition = MIDDLE.clone().addScaledVector(toSun, 90)

function World() {
  const { gl } = useThree()
  const world = useMemo(buildWorld, [])
  const watchQuality = useMemo(() => makeQualityWatcher(gl, world.grass), [gl, world])
  const sun = useRef<DirectionalLight>(null!)

  useEffect(() => {
    sun.current.target.position.copy(MIDDLE)
    sun.current.target.updateMatrixWorld()
    // The world never moves, so its shadows are drawn once and kept.
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl])

  useFrame(({ clock, camera, size }, dt) => {
    world.update(clock.elapsedTime, camera)
    watchQuality(dt, size)
  })

  const { sky, haze, ambient, fill } = light
  return (
    <>
      <color attach="background" args={[sky.low]} />
      <fog attach="fog" args={[haze.color, haze.from, haze.to]} />
      <primitive object={world.group} />
      <hemisphereLight args={[ambient.above, ambient.below, ambient.power]} />
      <directionalLight color={fill.color} intensity={fill.power} position={[-toSun.x, 0.5, -toSun.z]} />
      <directionalLight
        ref={sun}
        color={light.sun.color}
        intensity={light.sun.power}
        position={sunPosition}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0008}
        shadow-normalBias={0.12}
        shadow-radius={2.2}
        shadow-camera-left={-46}
        shadow-camera-right={46}
        shadow-camera-top={46}
        shadow-camera-bottom={-46}
        shadow-camera-near={10}
        shadow-camera-far={190}
      />
    </>
  )
}

/** Runs first in every frame: moves the clock, plays its sounds and points the camera. */
function Director() {
  const shot = useMemo<Shot>(
    () => ({ from: new Vector3(), at: new Vector3(), fov: 40, shake: 0, raise: 0, width: 0.72 }),
    [],
  )
  useFrame(({ camera, clock, size }, dt) => {
    const step = Math.min(dt, 0.1)
    const isTall = size.width < size.height
    followVoice(step)
    if (useGame.getState().screen === 'shout') {
      advanceClock(step)
      playShoutSounds()
      shootShout(shot, shoutClock.t, step, isTall)
    } else {
      shootHome(shot, clock.elapsedTime, isTall)
    }
    aimCamera(camera as PerspectiveCamera, shot, clock.elapsedTime, size.width, size.height)
  }, -1)
  return null
}

export function Stage() {
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={[1, BEST_SHARPNESS]}
      camera={{ fov: 40, near: 0.2, far: 460, position: [3, 12, 8] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
    >
      <Director />
      <World />
      <Cast />
    </Canvas>
  )
}
