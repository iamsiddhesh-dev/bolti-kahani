import { useGame } from '../store'

/** So long after the game has started it opens without the people. The kite says that the story is still opening. */
export const LONGEST_WAIT_MS = 15_000
/** The first frames with everybody are the slow ones. After these the village moves. */
const FIRST_FRAMES = 3
/** So long the marigold needs to open, from when the page was asked for. A fast phone waits for it. This time and the next are in curtain.css too. */
export const FLOWER_OPENS_MS = 1_700
const FADE_MS = 500

const startedAt = performance.now()
let isOpening = false

/** The curtain fades away over the village. The buttons and the kites come after it, so they move from their very first moment. */
export function openCurtain() {
  if (isOpening) return
  isOpening = true
  const curtain = document.getElementById('curtain')
  curtain?.classList.add('is-open')
  setTimeout(() => {
    curtain?.remove()
    useGame.setState({ open: true })
  }, FADE_MS)
}

/** Call what it gives back in every frame. `isReady` means that the people are there. */
export function watchFirstFrames(open = openCurtain) {
  let frames = 0
  let whole = 0
  return (isReady: boolean) => {
    frames++
    if (isReady) whole++
    // The village is made without any file. So with a slow network it is there too, and only the people come later.
    const isDrawn = whole > FIRST_FRAMES && performance.now() > FLOWER_OPENS_MS
    if (isDrawn || (frames > FIRST_FRAMES && performance.now() - startedAt > LONGEST_WAIT_MS)) open()
  }
}
