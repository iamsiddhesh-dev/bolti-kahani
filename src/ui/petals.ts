import { drawingAsText, FLOWER, petal } from './Flower'

const COLORS = ['#f07f13', '#ffa01f', '#ffc341']
const PETAL = petal(20, 9)
export const wantsCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A slow phone gets fewer petals. The kite measures it. */
export const pace = { isSlow: false }

type Spot = { x: number; y: number }

/** Something small that flies over the page and is gone. Only whole layers move, so it stays light. */
function fly(picture: string, { x, y }: Spot, frames: Keyframe[], timing: KeyframeAnimationOptions) {
  const layer = document.createElement('i')
  layer.className = 'flying'
  layer.innerHTML = picture
  layer.style.left = `${x}px`
  layer.style.top = `${y}px`
  document.body.append(layer)
  const flight = layer.animate(frames, { fill: 'both', ...timing })
  flight.onfinish = flight.oncancel = () => layer.remove()
  return flight
}

const petalOf = (i: number, size: number) =>
  `<svg viewBox="-8 -22 16 24" width="${size}" height="${size * 1.5}"><path d="${PETAL}" fill="${COLORS[i % COLORS.length]}"/></svg>`

/** Petals jump out all around, and then fall. */
export function burst({ x, y }: Spot, count = 14, wide = 1) {
  if (wantsCalm()) return
  const petals = pace.isSlow ? count >> 1 : count
  for (let i = 0; i < petals; i++) {
    const angle = (i / petals) * Math.PI * 2 + Math.random() * 0.5
    const far = (55 + Math.random() * 60) * wide
    const [dx, dy, turn] = [Math.cos(angle) * far, Math.sin(angle) * far - 40, angle * 60]
    fly(petalOf(i, 13), { x, y }, [
      { transform: 'scale(.3)', easing: 'cubic-bezier(.1, .8, .3, 1)' },
      { transform: `translate(${dx}px, ${dy}px) rotate(${turn}deg)`, offset: 0.3, easing: 'cubic-bezier(.45, 0, .8, .6)' },
      { transform: `translate(${dx * 1.25 - 26}px, ${dy + 130}px) rotate(${turn + 220}deg) scale(.8)`, opacity: 0 },
    ], { duration: 1250 + Math.random() * 500 })
  }
}

export function middleOf(element: Element): Spot {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

/** A few petals jump from every button that is tapped. */
export function petalsFromTaps({ target, clientX: x, clientY: y }: { target: EventTarget; clientX: number; clientY: number }) {
  const isButton = target instanceof Element && target.closest('button')
  if (isButton && (x || y)) burst({ x, y }, 6, 0.5) // a key has no place on the screen
}

/** The garland fell: a few petals come down along the top. */
export function petalsFall() {
  for (let i = 0; i < 5; i++) burst({ x: innerWidth * (0.1 + i * 0.2), y: innerHeight * 0.12 }, 5, 0.9)
}

const FLIES_MS = 820
const FLIES_AFTER_MS = 260
const FLOWER_PX = 34

/**
 * Where the flower is after a part `u` of its way, from 0 to 1. It goes up first and then more and more to the side.
 * That makes the bow, and it never flies past its place or turns back.
 */
export const onItsWay = (u: number, { x, y }: Spot): Spot => ({ x: u * u * x, y: (1.5 * u - 0.5 * u * u) * y })

/** A flower flies in a bow from the mic to its place. `done` comes when it lands, or at once if there is no way to fly. */
export function flyFlower(place: Element | undefined, done: () => void) {
  const mic = document.querySelector('.turn .mic')
  if (!mic || !place || wantsCalm()) return done()
  const [from, to] = [middleOf(mic), middleOf(place)]
  burst(from)
  const way = { x: to.x - from.x, y: to.y - from.y }
  const frames = Array.from({ length: 13 }, (_, i) => {
    const u = i / 12
    const v = 1 - u
    const { x, y } = onItsWay(u, way)
    return { transform: `translate(${x}px, ${y}px) scale(${2.6 * v * v + 4 * v * u + 0.85 * u * u}) rotate(${u * 300}deg)` }
  })
  let isOver = false
  const flower = fly(drawingAsText(FLOWER, FLOWER_PX), from, frames, { duration: FLIES_MS, delay: FLIES_AFTER_MS, easing: 'cubic-bezier(.45, .05, .35, 1)', fill: 'backwards' })
  void flower.finished.catch(() => {}).then(() => {
    if (isOver) return
    burst(to, 6, 0.4)
    done()
  })
  return () => {
    isOver = true
    flower.cancel()
  }
}
