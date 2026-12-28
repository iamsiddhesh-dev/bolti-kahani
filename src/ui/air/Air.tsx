import { useLayoutEffect, useRef } from 'react'
import { play } from '../../pages/open'
import { FLOWER_OPENED, NEXT_STORY } from '../../pages/homeWords'
import { garlandOf, garlandToday, useProgress } from '../../progress'
import { useGame } from '../../store'
import { sceneLeft, STORIES, STORY_IDS, storyFor, type StoryId } from '../../story'
import { FLOWER, LATER_BUD, NEXT_BUD, WEEK } from '../Flower'
import { Hand } from '../Hand'
import { PlayIcon } from '../icons'
import { Kite } from '../Kite'
import { T } from '../kit'
import { burst } from '../petals'
import { makeAir, type Cloud } from './engine'
import './air.css'

const CLOUDS: Cloud[] = [
  { x: 0.12, y: 0.5, near: 0.85, size: 0.7 }, { x: 0.85, y: 0.75, near: 0.9, size: 0.8 },
  { x: 0.3, y: 1, near: 1, size: 0.9 }, { x: 0.95, y: 1.25, near: 1.1, size: 1.1 },
  { x: 0.05, y: 1.45, near: 1.2, size: 1.3 }, { x: 0.7, y: 1.7, near: 1, size: 0.8 },
  { x: 0.4, y: 2.1, near: 1.5, size: 1.9 }, { x: 0.9, y: 2.5, near: 1.6, size: 2 },
]

/** The kites of Home. The child pulls one down and lets go, and it flies into its story. */
export function Air() {
  const layer = useRef<HTMLDivElement>(null)
  const heaven = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const hand = useRef<HTMLElement>(null)
  const kites = useRef<HTMLButtonElement[]>([])
  const clouds = useRef<HTMLElement[]>([])
  const air = useRef<ReturnType<typeof makeAir>>(undefined)

  const { ready, screen, blooming, goodbye, starting } = useGame()
  const progress = useProgress()
  const front = storyFor(progress)

  useLayoutEffect(() => {
    air.current = makeAir(
      {
        layer: layer.current!, heaven: heaven.current!, canvas: canvas.current!, hand: hand.current!, kites: kites.current,
        clouds: CLOUDS.map((cloud, i) => ({ cloud, element: clouds.current[i] })),
      },
      {
        onPress: () => void play(),
        onFront: (kite) => useProgress.setState({ picked: STORY_IDS[kite] }),
        onLanded: (spot) => burst(spot, 12, 0.7),
        onOver: () => useGame.setState({ flying: false }),
      },
      STORY_IDS.indexOf(storyFor(useProgress.getState())),
    )
    return () => air.current?.stop()
  }, [])

  const flowers = garlandOf(progress.days).length
  const onTail = flowers ? ((flowers - 1) % WEEK) + 1 : 0
  const isDone = garlandToday(progress.days) === 'done'
  useLayoutEffect(() => {
    const open = Array.from({ length: onTail }, () => FLOWER)
    const next = onTail > 0 && onTail < WEEK ? [isDone ? LATER_BUD : NEXT_BUD] : []
    air.current?.hang([...open, ...next], useGame.getState().blooming ? onTail - 1 : undefined)
  }, [onTail, isDone])

  const canStart = ready && !starting && !blooming
  const isFirstDay = progress.days.length === 0
  useLayoutEffect(() => air.current?.show(STORY_IDS.indexOf(front)), [front])
  useLayoutEffect(() => air.current?.rest(!canStart), [canStart])
  useLayoutEffect(() => air.current?.hint(isFirstDay && canStart), [isFirstDay, canStart])
  useLayoutEffect(() => {
    if (screen !== 'home') air.current?.sceneIsReady()
  }, [screen])

  const news = blooming ? FLOWER_OPENED.en : goodbye ? NEXT_STORY.en : undefined
  const wordsOn = (id: StoryId) => {
    if (id !== front) return undefined
    return news ?? (ready && sceneLeft({ ...progress, picked: id }) ? 'Keep playing' : undefined)
  }
  return (
    <div className="air" ref={layer}>
      <div className="heaven" ref={heaven} aria-hidden />
      <div className="clouds" aria-hidden>
        {CLOUDS.map((_, i) => (
          <i key={i} ref={(element) => void (clouds.current[i] = element!)}><PaperCloud /></i>
        ))}
      </div>
      <canvas ref={canvas} aria-hidden />
      {STORY_IDS.map((id, i) => {
        const { en, picture, colors } = STORIES[id]
        const words = wordsOn(id)
        return (
          <button
            key={id}
            ref={(element) => void (kites.current[i] = element!)}
            className="kite"
            aria-label={en}
            aria-disabled={!canStart}
          >
            <Kite colors={colors} pattern="sun" />
            <img src={picture} alt="" draggable={false} />
            <span className={`kite-name ${words ? 'is-news' : ''}`}><T en={!ready ? 'Opening…' : (words ?? en)} /></span>
            <span className="kite-go"><PlayIcon /></span>
          </button>
        )
      })}
      <Hand ref={hand} />
    </div>
  )
}

const PaperCloud = () => (
  <svg viewBox="0 0 120 56" width="190">
    <path d="M8,44 L20,26 L38,30 L50,10 L74,8 L86,24 L104,26 L114,44 L96,52 L24,52Z" fill="#fff" />
    <path d="M8,44 L38,30 L62,40 L50,52 L24,52Z M50,10 L74,8 L62,40 L38,30Z" fill="#f4ece6" />
    <path d="M62,40 L86,24 L104,26 L114,44 L96,52 L50,52Z" fill="#e6dce4" />
  </svg>
)
