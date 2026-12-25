import { useCallback, useRef, useState } from 'react'
import { listen } from './listen'
import { Stage, type StageHandle } from './Stage'
import { lightUp, wordsIn } from './words'

const LINE = 'She flies.'
const ACTION = 'flies'

type Status = 'idle' | 'connecting' | 'listening'

const lineWords = LINE.split(' ')
const nothingHeard = lineWords.map(() => false)

export function App() {
  const stage = useRef<StageHandle>(null)
  const onReady = useCallback((handle: StageHandle) => void (stage.current = handle), [])
  const stop = useRef(() => {})
  const [status, setStatus] = useState<Status>('idle')
  const [lit, setLit] = useState(nothingHeard)
  const [error, setError] = useState('')

  async function start() {
    let litSoFar = nothingHeard
    let flying = false

    setError('')
    setLit(nothingHeard)
    stage.current?.reset()
    setStatus('connecting')

    try {
      const session = listen({
        onListening: () => setStatus('listening'),
        onHeard: (text) => {
          const now = lightUp(LINE, text)
          litSoFar = litSoFar.map((on, i) => on || now[i])
          setLit(litSoFar)
          if (!flying && litSoFar[wordsIn(LINE).indexOf(ACTION)]) {
            flying = true
            stage.current?.fly()
          }
        },
        isComplete: () => litSoFar.every(Boolean),
      })
      stop.current = session.stop
      await session.done
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem))
    } finally {
      setStatus('idle')
    }
  }

  return (
    <main>
      <p className="line">
        {lineWords.map((word, i) => (
          <span key={word} className={lit[i] ? 'heard' : ''}>
            {word}{' '}
          </span>
        ))}
      </p>
      <Stage onReady={onReady} />
      <p>
        <button onClick={start} disabled={status !== 'idle'}>
          Mic
        </button>
        <button onClick={() => stop.current()} disabled={status !== 'listening'}>
          Stop
        </button>
        {status === 'connecting' && 'wait...'}
        {status === 'listening' && <b>speak now</b>}
      </p>
      {error && <p role="alert">Problem: {error}</p>}
    </main>
  )
}
