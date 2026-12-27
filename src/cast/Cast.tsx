import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, type Sprite } from 'three'
import { firstScene, SCENES, scenesOf, storyOf, storyWith, type Screen } from '../scenes'
import { narrated, voicesIn } from '../scenes/scene'
import { coachVoices } from '../speech/coach'
import { useLanguage, useProgress } from '../progress'
import { useGame } from '../store'
import { todaysStory, type StoryId } from '../story'
import { loadVoices } from '../voices'
import { gatherCompany, type Actors } from './company'
import { loadModels } from './rig'

function build() {
  const company = gatherCompany()
  if (todaysStory() === 'woodcutter') company.atPond()
  const scenes = Object.fromEntries(
    Object.entries(SCENES).map(([name, scene]) => [name, scene.stage(company)]),
  ) as Record<Screen, Actors>
  const group = new Group()
  group.add(company.group, ...Object.values(scenes).map((scene) => scene.group))
  return { group, scenes, company }
}

/** Only the very first words must be here before play. These come next, on the first screen. */
const loadFirstScene = (story: StoryId) => loadVoices([...voicesIn(storyOf(firstScene(story))), ...coachVoices()])

/** Everyone who moves. The scene on screen decides what they do. */
export function Cast() {
  const [loaded, setLoaded] = useState(false)
  const cast = useMemo(() => (loaded ? build() : undefined), [loaded])
  const { gl, scene, camera } = useThree()
  const playing = useGame((game) => storyWith(game.screen))
  const language = useLanguage()
  const narrator = useProgress((progress) => progress.narrator)
  const lastScreen = useRef<Screen>(undefined)

  useEffect(() => {
    // The flying words are painted in this font, so it must be here first.
    const font = document.fonts.load("800 40px 'Baloo 2'", 'Wolf!')
    const { captions, beatAt } = storyOf(firstScene(todaysStory()))!
    const voices = loadVoices([narrated(captions[beatAt(0)])])
    void Promise.all([loadModels(), font, voices]).then(() => {
      setLoaded(true)
    })
  }, [])

  useEffect(() => {
    if (loaded) void loadFirstScene(todaysStory())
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
    if (!playing) return
    const all = scenesOf(playing).flatMap((name) => voicesIn(storyOf(name)))
    void loadFirstScene(playing).then(() => loadVoices(all))
  }, [playing])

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
