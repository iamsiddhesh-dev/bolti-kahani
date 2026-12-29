import { useLayoutEffect, useRef } from 'react'
import type { English } from '../../languages'
import { useLanguage } from '../../progress'
import { T } from '../kit'

/** The words in the middle of a kite. All of them stay on the paper, in every language. */
export function KiteName({ en, isNews }: { en: English; isNews: boolean }) {
  const box = useFitOnKite(`${en} ${useLanguage()} ${isNews}`)
  return <span ref={box} className={`kite-name ${isNews ? 'is-news' : ''}`}><T en={en} /></span>
}

/** For a box in the middle of a kite. `words` is anything that changes with them. */
export function useFitOnKite(words: string) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const box = ref.current!
    const kite = box.parentElement!
    const fit = () => fitOnKite(box, kite.offsetWidth)
    const watch = new ResizeObserver(fit)
    watch.observe(kite)
    document.fonts.addEventListener('loadingdone', fit) // the letters of a language can come late, and they have another size
    fit()
    return () => {
      watch.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [words])
  return ref
}

const SMALLEST_PX = 13
/** As a part of the kite. More would lie on the picture and the button. */
const HIGHEST = 0.26

/** On a square that stands on its corner, a box in the middle fits if its width and its height together are not more than the kite. */
const fitsOnKite = (width: number, height: number, kite: number) => width + height <= kite && height <= kite * HIGHEST

export function fitOnKite(box: HTMLElement, kite: number) {
  box.style.fontSize = ''
  for (let size = parseFloat(getComputedStyle(box).fontSize); ; size--) {
    box.style.fontSize = `${size}px`
    makeNarrow(box, kite)
    if (fitsOnKite(box.offsetWidth, box.offsetHeight, kite) || size <= SMALLEST_PX) return
  }
}

/** A box with two lines stays as wide as it may be. This finds the narrowest one with the same lines. */
function makeNarrow(box: HTMLElement, kite: number) {
  box.style.width = ''
  box.style.maxWidth = `${kite * 0.86}px`
  const height = box.offsetHeight
  let [tooNarrow, fits] = [0, box.offsetWidth]
  while (fits - tooNarrow > 1) {
    const width = (tooNarrow + fits) / 2
    box.style.width = `${width}px`
    if (box.offsetHeight > height || box.scrollWidth > box.clientWidth) tooNarrow = width
    else fits = width
  }
  box.style.width = `${Math.ceil(fits)}px`
}
