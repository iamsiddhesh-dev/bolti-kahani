import { bell, note } from '../sound'
import { useGame } from '../store'

let last = useGame.getState()

/** The sounds of the child's turn, the same in every scene: speak now, a word was heard, well said. */
export function playTurnSounds() {
  const game = useGame.getState()
  const wordsLit = game.lit.filter(Boolean).length
  if (game.mic === 'speak' && last.mic === 'ready') {
    bell(784, 0.26)
    bell(1175, 0.24, 0.11)
  }
  if (wordsLit > last.lit.filter(Boolean).length) {
    note({ from: 540 + wordsLit * 120, to: 580 + wordsLit * 125, length: 0.12, volume: 0.12 })
  }
  if (game.said && !last.said) [880, 1109, 1319].forEach((pitch, i) => bell(pitch, 0.2, i * 0.08))
  last = game
}
