import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, type Sprite } from 'three'
import { SCENES, scenesOf, storyOf, storyWith, type Screen } from '../scenes'
import { firstWords, narrated, voicesIn } from '../scenes/scene'
import { coachVoices } from '../speech/coach'
import { useLanguage, useProgress } from '../progress'
import { useGame } from '../store'
import { sceneToPlay, STORIES } from '../story'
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

const pictures: HTMLImageElement[] = []
/** The kites come right after the curtain, and their pictures with them. Without one the game works too. */
function kitePictures() {
  pictures.push(...Object.values(STORIES).map(({ picture }) => Object.assign(new Image(), { src: picture })))
  return Promise.all(pictures.map((picture) => picture.decode().catch(() => {})))
}

const FIRST_WAIT_MS = 1_000
const LONGEST_WAIT_MS = 10_000

/** Without the people there is no story. If the internet is gone, it tries again until they are here, or until the page is gone. */
async function keepLoadingModels(isGone: () => boolean) {
  for (let ms = FIRST_WAIT_MS; !isGone(); ms = Math.min(ms * 1.5, LONGEST_WAIT_MS)) {
    try {
      return await loadModels()
    } catch (problem) {
      console.warn('the people did not load:', problem)
      await new Promise((resolve) => setTimeout(resolve, ms))
    }
  }
}

/** Only the very first words must be here before play. These come next, on the first screen. */
const loadScene = (scene: Screen) => loadVoices([...voicesIn(storyOf(scene)), ...coachVoices()])

/** Everyone who moves. The scene on screen decides what they do. */
export function Cast() {
  const [loaded, setLoaded] = useState(false)
  const cast = useMemo(() => (loaded ? build() : undefined), [loaded])
  const { gl, scene, camera } = useThree()
  const playing = useGame((game) => storyWith(game.screen))
  const language = useLanguage()
  const narrator = useProgress((progress) => progress.narrator)
  const next = useProgress(sceneToPlay)
  const needsPond = storyWith(next) === 'woodcutter'
  const lastScreen = useRef<Screen>(undefined)

  useEffect(() => {
    let isGone = false
    // The flying words are painted in this font, so it must be here first. A browser does not load it twice.
    const font = document.fonts.load("800 40px 'Baloo 2'", 'Wolf!').catch(() => {})
    const voices = loadVoices([narrated(firstWords(storyOf(sceneToPlay())!))])
    void Promise.all([keepLoadingModels(() => isGone), font, voices, kitePictures()])
      .then(() => document.fonts.ready) // the letters of the picked language, see App.tsx
      .then(() => isGone || setLoaded(true))
    return () => {
      isGone = true
    }
  }, [])

  useEffect(() => {
    if (loaded) void loadScene(next)
  }, [loaded, language, narrator, next])

  useEffect(() => {
    if (!cast) return
    if (needsPond) cast.company.atPond()
    // Get everything onto the graphics chip now, so nothing stutters the first time it is seen.
    gl.compile(scene, camera)
    cast.group.traverse((node) => {
      const texture = (node as Sprite).isSprite && (node as Sprite).material.map
      if (texture) gl.initTexture(texture)
    })
    useGame.setState({ ready: true })
  }, [cast, needsPond, gl, scene, camera])

  useEffect(() => {
    // The rest come while the child is in their first scene, so nobody waits for them.
    if (!playing) return
    const all = scenesOf(playing).flatMap((name) => voicesIn(storyOf(name)))
    void loadScene(useGame.getState().screen).then(() => loadVoices(all))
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
