import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { NeutralToneMapping, PCFShadowMap, Vector3, type DirectionalLight, type PerspectiveCamera } from 'three'
import { Cast } from '../cast/Cast'
import { light } from '../look'
import { SCENES, storyOf, type Screen } from '../scenes'
import { advanceClock, clock as storyClock } from '../scenes/clock'
import { playTurnSounds } from '../scenes/turnSounds'
import { followVoice } from '../speech/voice'
import { isPaper, type PageName } from '../pages/names'
import { useGame } from '../store'
import { watchFirstFrames } from '../ui/curtain'
import { buildWorld } from '../world/world'
import { makeDawn } from './dawn'
import { findOnScreen } from './onScreen'
import { BEST_SHARPNESS, makeQualityWatcher } from './quality'
import { aimCamera, type Shot } from './shot'

const MIDDLE = new Vector3(0, 2, -26)
const toSun = new Vector3(...light.sun.direction).normalize()
const sunPosition = MIDDLE.clone().addScaledVector(toSun, 90)

function World() {
  const { gl, scene } = useThree()
  const world = useMemo(buildWorld, [])
  const watchQuality = useMemo(() => makeQualityWatcher(gl, world.grass), [gl, world])
  const riseSun = useMemo(() => makeDawn(gl, scene, world.dome), [gl, scene, world])
  const sun = useRef<DirectionalLight>(null!)

  useEffect(() => {
    sun.current.target.position.copy(MIDDLE)
    sun.current.target.updateMatrixWorld()
    // The world never moves, so its shadows are drawn once and kept.
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl])

  useFrame(({ clock, camera, size }, dt) => {
    const isHome = useGame.getState().screen === 'home'
    world.liftBirds(isHome)
    world.update(clock.elapsedTime, camera)
    riseSun(Math.min(dt, 0.1))
    if (isHome) findOnScreen(camera, size)
    if (!isBehindPaper(useGame.getState())) watchQuality(dt, size) // a slow background is not a slow phone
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
    playTurnSounds()
    const playing = storyOf(useGame.getState().screen)
    if (playing) advanceClock(playing, step)
    const { screen } = useGame.getState() // the clock may have moved us to the next scene
    SCENES[screen].shoot(shot, storyOf(screen) ? storyClock.t : clock.elapsedTime, step, isTall)
    aimCamera(camera as PerspectiveCamera, shot, clock.elapsedTime, size.width, size.height)
  }, -1)
  return null
}

/** Opens the curtain when the village and its people are drawn. */
function Opening() {
  const watch = useMemo(watchFirstFrames, [])
  useFrame(() => watch(useGame.getState().ready))
  return null
}

const isBehindPaper = ({ screen, page }: { screen: Screen; page: PageName }) => screen === 'home' && isPaper(page)

const GLIDE_MS = 1500
const BACKGROUND_FRAME_MS = 50

/**
 * Asks for every frame. Behind a paper page the village is only a background, so there it is drawn 20 times a second,
 * once the camera has glided into place. Changing `frameloop` instead would restart the clock, and everything would jump.
 */
function Pace() {
  const { invalidate } = useThree()
  const isCovered = useGame(isBehindPaper)
  const isSlow = useRef(false)
  useEffect(() => {
    invalidate()
    if (!isCovered) return
    let frames = 0
    const glide = setTimeout(() => {
      isSlow.current = true
      frames = window.setInterval(() => invalidate(), BACKGROUND_FRAME_MS)
    }, GLIDE_MS)
    return () => {
      clearTimeout(glide)
      clearInterval(frames)
      isSlow.current = false
    }
  }, [invalidate, isCovered])
  useFrame(() => {
    if (!isSlow.current) invalidate()
  })
  return null
}

export function Stage() {
  return (
    <Canvas
      frameloop="demand"
      shadows={{ type: PCFShadowMap }}
      dpr={[1, BEST_SHARPNESS]}
      camera={{ fov: 40, near: 0.2, far: 460, position: [3, 12, 8] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
    >
      <Pace />
      <Director />
      <World />
      <Cast />
      <Opening />
    </Canvas>
  )
}
