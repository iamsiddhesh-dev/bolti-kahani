import { useGame } from '../store'
import { hush } from '../voices'
import { listen } from './listen'
import { setLoudness } from './voice'
import { isSaid, lightUp, wordsIn } from './words'

/** The flower stays shut at least this long, so "speak now" is a clear moment. */
const GET_READY_MS = 700

let turn: ReturnType<typeof listen> | undefined

/**
 * The child's turn to speak. It opens the mic, keeps the flower true and lights up the words.
 * When the line is heard it sets `said`, and that is what moves the story.
 * Settles with true if the mic worked but the line was not heard.
 */
export async function takeTurn(line: string) {
  endTurn()
  hush()
  let lit = wordsIn(line).map(() => false)
  useGame.setState({ mic: 'ready', lit, said: false, help: false })
  const openAt = performance.now() + GET_READY_MS

  const thisTurn = listen({
    onLoudness: setLoudness,
    onListening() {
      setTimeout(() => {
        const stillWaiting = turn === thisTurn && useGame.getState().mic === 'ready'
        if (stillWaiting) useGame.setState({ mic: 'speak' })
      }, openAt - performance.now())
    },
    onVoice: () => useGame.setState({ mic: 'hearing' }),
    onHeard(text, isFinal) {
      const now = lightUp(line, text)
      lit = lit.map((on, i) => on || now[i])
      if (isSaid(line, lit)) {
        endTurn()
        useGame.setState({ lit, said: true, mic: 'done' })
      } else {
        useGame.setState({ lit, mic: isFinal ? 'speak' : 'hearing' })
      }
    },
  })
  turn = thisTurn

  let micWorks = true
  try {
    await thisTurn.done
  } catch (problem) {
    console.warn('speech stopped:', problem)
    micWorks = false
  }
  if (turn !== thisTurn) return false
  endTurn()
  if (micWorks) return true
  // Trying again won't help. The help menu has a way on.
  useGame.setState({ mic: 'missed', help: true })
  return false
}

export function endTurn() {
  const last = turn
  turn = undefined
  last?.stop()
  setLoudness(0)
}

/** Goes on as if the line was said. */
export function skipTurn(line: string) {
  endTurn()
  useGame.setState({ mic: 'done', lit: wordsIn(line).map(() => true), said: true })
}
