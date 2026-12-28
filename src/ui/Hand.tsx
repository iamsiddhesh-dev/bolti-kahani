import { useEffect, useState, type Ref } from 'react'

const GLOVE =
  'M30,64 V12 a8.5,8.5 0 0 1 17,0 V44 a7.4,7.4 0 0 1 14,2 a7.2,7.2 0 0 1 13.4,3 a6.8,6.8 0 0 1 12.6,4 V74 ' +
  'c0,14 -8,23 -21,23 H48 c-9,0 -14,-4 -19,-10 L11,65 c-4.6,-6.4 4,-13.6 10,-8.4Z'

/**
 * A big hand that shows where to tap. The tip of its finger is its zero point, so it touches exactly the place it is put at.
 * The kite moves the one on Home itself.
 */
export const Hand = ({ ref }: { ref?: Ref<HTMLElement> }) => (
  <i className="hand" ref={ref} aria-hidden>
    <b />
    <svg viewBox="0 0 100 124">
      <path d={GLOVE} transform="translate(5 6)" fill="#3b1720" opacity=".28" />
      <g stroke="#571a17" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M40,92 H79 V112 a5,5 0 0 1 -5,5 H45 a5,5 0 0 1 -5,-5Z" fill="#e2407c" />
        <path d="M44,104 H75" stroke="#ffc341" strokeWidth="5" strokeLinecap="butt" />
        <path d={GLOVE} fill="#fffaf0" />
        <path d="M47,44 V60 M61,48 V61 M74.4,51 V62" fill="none" strokeWidth="3" />
      </g>
      <path d="M34.5,14 a4,4 0 0 1 8,0 V18 H34.5Z" fill="#f6d9c0" />
    </svg>
  </i>
)

/** The hand comes when a child stops and waits. It points at the middle of what it is in. */
export function HandAfter({ ms = 5000 }: { ms?: number }) {
  const [isIdle, setIsIdle] = useState(false)
  useEffect(() => {
    let timer = 0
    const again = () => {
      setIsIdle(false)
      clearTimeout(timer)
      timer = window.setTimeout(() => setIsIdle(true), ms)
    }
    again()
    addEventListener('pointerdown', again)
    return () => {
      clearTimeout(timer)
      removeEventListener('pointerdown', again)
    }
  }, [ms])
  return isIdle ? <Hand /> : null
}
