import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, type Sprite } from 'three'
import { FIRST, SCENES, storyOf, type Screen } from '../scenes'
import { narrated, voicesIn } from '../scenes/scene'
import { coachVoices } from '../speech/coach'
import { useLanguage, useProgress } from '../progress'
import { useGame } from '../store'
import { loadVoices } from '../voices'
import { gatherCompany, type Actors } from './company'
import { loadModels } from './rig'

function build() {
  const company = gatherCompany()
  const scenes = Object.fromEntries(
    Object.entries(SCENES).map(([name, scene]) => [name, scene.stage(company)]),
  ) as Record<Screen, Actors>
  const group = new Group()
  group.add(company.group, ...Object.values(scenes).map((scene) => scene.group))
  return { group, scenes, company }
}

/** Only the very first words must be here before play. These come next, on the first screen. */
const loadFirstScene = () => loadVoices([...voicesIn(storyOf(FIRST)), ...coachVoices()])

/** Everyone who moves. The scene on screen decides what they do. */
export function Cast() {
  const [loaded, setLoaded] = useState(false)
  const cast = useMemo(() => (loaded ? build() : undefined), [loaded])
  const { gl, scene, camera } = useThree()
  const isPlaying = useGame((game) => game.screen !== 'home')
  const language = useLanguage()
  const narrator = useProgress((progress) => progress.narrator)
  const lastScreen = useRef<Screen>(undefined)

  useEffect(() => {
    // The flying words are painted in this font, so it must be here first.
    const font = document.fonts.load("800 40px 'Baloo 2'", 'Wolf!')
    const { captions, beatAt } = storyOf(FIRST)!
    const voices = loadVoices([narrated(captions[beatAt(0)])])
    void Promise.all([loadModels(), font, voices]).then(() => {
      setLoaded(true)
    })
  }, [])

  useEffect(() => {
    if (loaded) void loadFirstScene()
  }, [loaded, language, narrator])

  useEffect(() => {
    if (!cast) return
    // Get everything onto the graphics chip now, so nothing stutters the first time it is seen.
    gl.compile(scene, camera)
    cast.group.traverse((node) => {
      const texture = (node as Sprite).isSprite && (node as Sprite).material.map
      if (texture) gl.initTexture(texture)
    })
    useGame.setState({ ready: true })
  }, [cast, gl, scene, camera])

  useEffect(() => {
    // The rest come while the first scene plays, so nobody waits for them.
    if (!isPlaying) return
    const all = Object.keys(SCENES).flatMap((name) => voicesIn(storyOf(name as Screen)))
    void loadFirstScene().then(() => loadVoices(all))
  }, [isPlaying])

  useFrame(({ clock, camera }, dt) => {
    if (!cast) return
    const { screen } = useGame.getState()
    const step = Math.min(dt, 0.1)
    if (screen !== lastScreen.current) cast.company.reset()
    lastScreen.current = screen
    for (const [name, { group }] of Object.entries(cast.scenes)) group.visible = name === screen
    cast.scenes[screen].update(clock.elapsedTime, step)
    cast.company.dust.update(step, camera)
  })
  return cast ? <primitive object={cast.group} /> : null
}
