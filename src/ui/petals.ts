import { FLOWER, MIC, petal } from './Flower'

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

/**
 * The whole way of a flower is one movement, so each part starts before the last one ends, in milliseconds: it opens over the mic
 * until OPEN_MS, leaves, meets its bud, and lands while the bud opens.
 */
const OPEN_MS = 260
const LEAVES_MS = 150
const MEETS_MS = 1030
export const LANDS_MS = 1100
export const RESTS_MS = 1850
const FRAME_MS = 1000 / 60
/** How much it opens before it leaves, how small it is when it meets the bud, and how far the bow swings out for its length. */
const OPEN = 1.12
const IN_BUD = 0.6
const BOW = 0.1

const part = (ms: number, from: number, to: number) => Math.min(1, Math.max(0, (ms - from) / (to - from)))
const soft = (u: number) => u * u * (3 - 2 * u)
/** It leaves softly, is fastest half way, and comes in softly. */
const flown = (u: number) => 1 - (1 - u * u) ** 2.3
/** From 0 to 1, a bit too far and back, like a spring. */
const spring = (ms: number) => 1 - Math.exp(-ms / 200) * (Math.cos(ms / 70) + 0.35 * Math.sin(ms / 70))

/**
 * Where the flower is, seen from its place on the garland, and how big. `mic` is where it starts, and `size` is how big the mic is.
 * The bow swings out on the other side of the bud, so the flower never flies past its place.
 */
export function flowerAt(ms: number, mic: Spot, size: number) {
  const way = flown(part(ms, LEAVES_MS, LANDS_MS))
  const out = BOW * 4 * way * (1 - way) * (mic.x < 0 ? -1 : 1)
  const open = size * (1 + (OPEN - 1) * soft(part(ms, 0, OPEN_MS)))
  return {
    x: mic.x * (1 - way) + mic.y * out,
    y: mic.y * (1 - way) - mic.x * out,
    scale: open + (IN_BUD - open) * way ** 1.6 + (1 - IN_BUD) * spring(Math.max(0, ms - MEETS_MS)),
  }
}

const framesOf = (ms: number, frameAt: (ms: number) => Keyframe) =>
  Array.from({ length: Math.round(ms / FRAME_MS) + 1 }, (_, i) => frameAt(i * FRAME_MS))

/**
 * The new flower of the garland comes from the mic to its bud. It is the same flower all the way, so nothing can jump when it lands.
 * `done` comes when the bud is open, or at once if there is no way to fly.
 */
export function flyFlower(place: Element, done: () => void) {
  const mic = document.querySelector('.turn .mic-flower')
  const [flower, bud] = [place.querySelector<HTMLElement>('.flower'), place.querySelector('.bud')]
  if (!mic || !flower || !bud || wantsCalm()) return done()
  const [from, to] = [middleOf(mic), middleOf(place)]
  const way = { x: from.x - to.x, y: from.y - to.y }
  const size = ((mic.getBoundingClientRect().width / MIC.half) * MIC.scale * FLOWER.half) / flower.clientWidth
  // With two animations of one element the browser would move it with the processor, and a slow phone is busy with the village.
  flower.style.animation = 'none'
  const flight = flower.animate(
    framesOf(RESTS_MS, (ms) => {
      const { x, y, scale } = flowerAt(ms, way, size)
      return { translate: `${x}px ${y}px`, scale: `${scale}`, opacity: part(ms, 0, 120) }
    }),
    RESTS_MS,
  )
  const opening = bud.animate({ opacity: [1, 0] }, { duration: 140, delay: MEETS_MS, fill: 'forwards' })
  // Something light has landed: its side of the string goes down a little and swings out.
  const garland = place.parentElement!
  const { left, width } = garland.getBoundingClientRect()
  const side = ((to.x - left) / width) * 2 - 1
  const swing = garland.animate(
    framesOf(1100, (ms) => {
      const now = Math.exp(-ms / 260) * Math.sin(ms / 95)
      return { translate: `0 ${4 * now}px`, rotate: `${1.6 * side * now}deg` }
    }),
    { duration: 1100, delay: MEETS_MS },
  )
  opening.onfinish = () => {
    burst(to, 5, 0.4)
    done()
  }
  return () => [flight, opening, swing].forEach((move) => move.cancel())
}
