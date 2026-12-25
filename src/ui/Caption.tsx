import { useGame } from '../store'

export function Caption({ en, hi }: { en: string; hi: string }) {
  const hindi = useGame((game) => game.hindi)
  return (
    <div className="caption">
      <p>{en}</p>
      {hindi && <p lang="hi">{hi}</p>}
    </div>
  )
}
