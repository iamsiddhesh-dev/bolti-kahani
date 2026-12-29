import { pickedLanguage } from '../progress'
import { lineVoice, promptOf, type Line } from '../scenes/scene'
import { useGame } from '../store'
import { say } from '../voices'
import { newRun, sayNowYou, sayTogether, stopCoach } from './coach'
import { takeTurn } from './turn'

/** What the child has done with this line so far. */
let misses = 0

type Look = {
  /** The English words stand open. Otherwise the child says them from memory. */
  onOpen: (isOpen: boolean) => void
  /** Something was heard, so the child has spoken. */
  onSpoke: () => void
}

/**
 * The storyteller says what a line means, and the child says it in English from memory. After one miss they see and hear it.
 * After two they say it together, and then anything they say is enough. A child who listens in English hears the line itself first, and then it shuts.
 */
export function practise(line: Line, look: Look) {
  misses = 0
  return ask(line, look)
}

/** The child wants to hear the English. */
export const hearPractice = (line: Line, look: Look) => ask(line, look, true)

async function ask(line: Line, look: Look, isHelp = false): Promise<void> {
  stopCoach()
  const isOver = newRun()
  useGame.setState({ mic: 'off', lit: [], said: false, help: false })
  const isEnglish = pickedLanguage() === 'en'
  look.onOpen(isHelp || isEnglish)
  await say(isHelp ? lineVoice(line) : promptOf(line)[0])
  if (isOver()) return
  await sayNowYou()
  if (isOver()) return
  if (!isHelp) look.onOpen(false)
  const heard = await speaks(line, look)
  if (isOver() || heard === undefined) return

  misses++
  if (misses === 1) return ask(line, look, true)
  look.onOpen(true)
  await sayTogether(lineVoice(line), () => speaks(line, look, true), isOver)
}

async function speaks(line: Line, look: Look, anything = false) {
  const heard = await takeTurn(line.en, anything)
  if (useGame.getState().said || heard) look.onSpoke()
  return heard
}
