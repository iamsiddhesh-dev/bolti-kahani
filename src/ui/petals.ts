const COLORS = ['#ffa01f', '#ffc341', '#f07f13', '#ffc341', '#ffa01f', '#fff4dd']
const wantsCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type Petal = {
  /** Where it starts on the screen, and how far it goes. */
  from: { x: number; y: number }
  by: { x: number; y: number }
  turn: number
  size: number
  ms: number
  delay?: number
}

/** One petal that flies, fades and is gone. Only whole layers move, so it stays light. */
function drop({ from, by, turn, size, ms, delay = 0 }: Petal, i: number) {
  const petal = document.createElement('i')
  petal.className = 'petal'
  Object.assign(petal.style, {
    left: `${from.x}px`,
    top: `${from.y}px`,
    width: `${size}px`,
    height: `${size * 1.5}px`,
    background: COLORS[i % COLORS.length],
  })
  document.body.append(petal)
  const flight = petal.animate(
    [
      { transform: `rotate(${turn * 0.3}deg) scale(.4)`, opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { opacity: 1, offset: 0.65 },
      { transform: `translate(${by.x}px, ${by.y}px) rotate(${turn}deg)`, opacity: 0 },
    ],
    { duration: ms, delay, easing: 'cubic-bezier(.15, .7, .4, 1)', fill: 'both' },
  )
  flight.onfinish = flight.oncancel = () => petal.remove()
}

/** Five petals jump from every button that is tapped. */
export function petalsFromTaps({ target, clientX: x, clientY: y }: { target: EventTarget; clientX: number; clientY: number }) {
  const isButton = target instanceof Element && target.closest('button')
  if (!isButton || (!x && !y) || wantsCalm()) return // a key has no place on the screen
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (i - 2) * 0.62
    const by = { x: Math.cos(angle) * 58, y: Math.sin(angle) * 50 + 14 }
    drop({ from: { x, y }, by, turn: (i - 2) * 70, size: 10, ms: 620 }, i)
  }
}

/** Today's flower is open: petals come down once, slowly. */
export function rainPetals() {
  if (wantsCalm()) return
  for (let i = 0; i < 16; i++) {
    const from = { x: ((i * 0.618) % 1) * innerWidth, y: -20 }
    const by = { x: (i % 2 ? 40 : -40) + (i % 5) * 8, y: innerHeight * (0.75 + (i % 4) * 0.1) }
    drop({ from, by, turn: 260 + i * 40, size: 9 + (i % 3) * 3, ms: 3000 + (i % 5) * 260, delay: i * 80 }, i)
  }
}
