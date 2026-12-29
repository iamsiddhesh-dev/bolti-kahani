import { rememberSaid } from '../progress'
import { useGame } from '../store'
import { hush } from '../voices'
import { isDayOver, isMicOff, listen } from './listen'
import { FOR_A_LINE, FOR_OWN_WORDS, type Patience } from './patience'
import { setLoudness } from './voice'
import { isSaid, lightUp, wordsIn } from './words'

/** The flower stays shut at least this long, so "speak now" is a clear moment. */
const GET_READY_MS = 700

let turn: ReturnType<typeof listen> | undefined

type Failure = 'missed' | 'blocked' | 'offline' | 'resting'
/** An answer that takes longer is as bad as none. */
const ANSWER_MS = 2_000

/** The child should read the real reason. */
async function whatFailed(problem: unknown): Promise<Failure> {
  if (isMicOff(problem)) return 'blocked'
  if (isDayOver(problem)) return 'resting'
  try {
    await fetch('/', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(ANSWER_MS) })
    return 'missed'
  } catch {
    return 'offline'
  }
}

/** Opens the mic and keeps the flower true. Settles when the mic is shut: did it work, or was it stopped? */
async function openMic(onHeard: (text: string, isFinal: boolean) => void, patience: Patience) {
  const openAt = performance.now() + GET_READY_MS
  const thisTurn = listen(
    {
      onLoudness: setLoudness,
      onListening() {
        setTimeout(() => {
          const stillWaiting = turn === thisTurn && useGame.getState().mic === 'ready'
          if (stillWaiting) useGame.setState({ mic: 'speak' })
        }, openAt - performance.now())
      },
      onVoice: () => useGame.setState({ mic: 'hearing' }),
      onHeard,
    },
    patience,
  )
  turn = thisTurn

  let failed: Failure | undefined
  try {
    await thisTurn.done
  } catch (problem) {
    console.warn('speech stopped:', problem)
    failed = await whatFailed(problem)
  }
  if (turn !== thisTurn) return 'stopped'
  endTurn()
  if (!failed) return 'worked'
  // Trying again may not help. The help menu has a way on.
  useGame.setState({ mic: failed, help: true })
  return 'broken'
}

/**
 * The child's turn to say a line. It lights up the words.
 * When the line is heard it sets `said`, and that is what moves the story.
 * After they said it together, `anything` they say is enough.
 * Settles with what was heard if the mic worked but the line was not said, or with nothing if there is no need to help.
 */
export async function takeTurn(line: string, anything = false) {
  endTurn()
  hush()
  let lit = wordsIn(line).map(() => false)
  let heard = ''
  useGame.setState({ mic: 'ready', lit, said: false, help: false })
  const mic = await openMic((text, isFinal) => {
    heard = text
    lit = lightUp(line, text)
    if (isSaid(line, lit)) {
      endTurn()
      rememberSaid(line)
      useGame.setState({ lit, said: true, mic: 'done' })
    } else if (anything && isFinal && text.trim()) {
      skipTurn(line)
    } else {
      useGame.setState({ lit, mic: isFinal ? 'speak' : 'hearing' })
    }
  }, FOR_A_LINE)
  if (mic !== 'worked') return undefined
  if (!anything || !heard.trim()) return heard.trim()
  skipTurn(line)
}

/**
 * The child says anything they like. Settles with their words, '' if there were none, or nothing if the mic failed.
 * `onWords` gets everything heard so far. `isFinal` means the child has paused, but they may go on.
 */
export async function takeFreeTurn(onWords: (words: string, isFinal: boolean) => void) {
  endTurn()
  hush()
  useGame.setState({ mic: 'ready', lit: [], said: false, help: false })
  let words = ''
  const mic = await openMic((text, isFinal) => {
    words = text.trim()
    onWords(words, isFinal)
  }, FOR_OWN_WORDS)
  return mic === 'worked' ? words : undefined
}

export function endTurn() {
  const last = turn
  turn = undefined
  last?.stop()
  setLoudness(0)
}

/** The child stays quiet, also after all the help. The story waits, and the help menu has a way to hear it again and a way on. */
export function waitForChild() {
  endTurn()
  useGame.setState({ mic: 'missed', help: true })
}

/** Goes on as if the line was said. */
export function skipTurn(line: string) {
  endTurn()
  useGame.setState({ mic: 'done', lit: wordsIn(line).map(() => true), said: true })
}
