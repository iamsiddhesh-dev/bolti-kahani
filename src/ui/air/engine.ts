import { onScreen } from '../../stage/onScreen'
import type { Drawing } from '../Flower'
import { pace, wantsCalm } from '../petals'
import { between, clamp, ease, mix, type Spot } from './numbers'
import { awayFrom, placeOf, placesOn, type Places } from './places'
import { FLOWER_LANDS_MS, makeTail } from './tail'

const STEP = 1 / 90
const FLIGHT_SECONDS = 1.9
/** Parts of the flight, 0 to 1. */
const COVERED = 0.56 // only sky, so the scene behind it can change
const OPENS = 0.7 // the paper of the kite opens like a window into the story
/** How far up the kite goes, in screens, and how much of it the village shows. */
const CLIMB = 2.1
const VILLAGE = 0.62
/** Pulled this far, or swiped this far, in pixels. */
const PULLED = 46
const SWIPED = 36
const STARTS_TO_MOVE = 8
const DIP = 52
/** One round of the hand that shows how to pull, in seconds, and how long it stays away after a touch. */
const HINT_ROUND = 3.2
const HINT_AGAIN = 7

type Kite = { element: HTMLElement; x: number; y: number; size: number; turn: number; vx: number; vy: number; vsize: number; vturn: number; away: number }
type Drag = { kite: number; x: number; y: number; from: number; kind?: 'pull' | 'swipe'; dx: number; dy: number; far: number; ticked?: boolean }

type AirParts = {
  layer: HTMLElement
  canvas: HTMLCanvasElement
  hand: HTMLElement
  heaven: HTMLElement
  clouds: { element: HTMLElement; cloud: Cloud }[]
  kites: HTMLElement[]
}
type AirEvents = {
  /** The kite in front was tapped, or pulled down and let go. */
  onPress: () => void
  /** The child brought another kite to the front, and it has come to rest. */
  onFront: (kite: number) => void
  onLanded: (spot: Spot) => void
  /** The story can be seen. */
  onOver: () => void
}
/** Where a cloud is, in screens, how near it is and how big. */
export type Cloud = { x: number; y: number; near: number; size: number }

/** The one that is on the page. open.ts tells it when to dip and when to fly. */
let current: ReturnType<typeof makeAir> | undefined

/** The kite goes down a little and waits, like before a jump. */
export const dipKite = () => current?.dip()
/** The kite flies up. Settles when only sky is on the screen. Gives nothing if there is no kite, or if nothing should move. */
export const flyKite = () => (wantsCalm() ? undefined : current?.fly())

/**
 * The kites of Home, their string and their tail. One loop moves them all: springs for the kites, a rope for the tail,
 * and one wind for both. The kites are buttons, and everything thin is on one canvas, so a slow phone has little to do.
 */
export function makeAir({ layer, canvas, hand, heaven, clouds, kites: elements }: AirParts, events: AirEvents, front: number) {
  const pen = canvas.getContext('2d')!
  const count = elements.length
  const village = document.querySelector<HTMLElement>('.village')
  let places: Places = placesOn(innerWidth, innerHeight)
  let sharp = 1
  let mode: 'home' | 'wait' | 'fly' = 'home'
  /** The kite in front, and where the row is on its way there. They count on for ever, the ring goes round. */
  let goal = front
  let at = front
  let told = front
  let time = 0
  let dip = 0
  let drag: Drag | undefined
  let isHinting = false
  let hintFrom = 0
  let flight: { done: number; climbed: number; covered: () => void; isCovered: boolean } | undefined
  let isSceneReady = false
  let marks: Drawing[] = []
  let tail = makeTail([], places, places.front)
  let slow = 0

  const wrap = (kite: number) => ((kite % count) + count) % count
  const isFront = (i: number) => wrap(goal) === i
  const main = () => kites[wrap(goal)]
  const endOf = ({ x, y, size, turn }: Kite): Spot => {
    const down = places.kite * 0.55 * size
    return { x: x - Math.sin(turn) * down, y: y + Math.cos(turn) * down }
  }

  function measure() {
    const card = document.querySelector<HTMLElement>('.today')
    places = placesOn(layer.clientWidth, layer.clientHeight, card?.offsetTop)
    layer.style.setProperty('--kite', `${places.kite}px`)
    sharp = Math.min(devicePixelRatio || 1, pace.isSlow ? 1 : 1.5)
    canvas.width = Math.round(places.width * sharp)
    canvas.height = Math.round(places.height * sharp)
  }
  measure()

  /** They come down from above, the next one a little from the right. */
  const kites: Kite[] = elements.map((element, i) => {
    const away = awayFrom(at, i, count)
    const { x, size } = placeOf(away, places)
    return { element, x: x + (away ? places.width * 0.3 : 0), y: -places.kite * 1.3, size, turn: 0.25, vx: 0, vy: 0, vsize: 0, vturn: 0, away }
  })

  function step(dt: number) {
    time += dt
    const side = Math.sin(time * 0.83) * 0.6 + Math.sin(time * 1.9 + 1) * 0.3
    const lift = Math.sin(time * 1.13 + 0.6)
    kites.forEach((kite, i) => {
      const away = awayFrom(at, i, count)
      if (count > 1 && Math.abs(away - kite.away) > count / 2) {
        // Gone on the left, so it comes back on the right.
        kite.x = away > 0 ? places.width + places.kite : -places.kite
        kite.vx = 0
      }
      kite.away = away
      const to = placeOf(away, places)
      const isMain = isFront(i)
      const isPulled = isMain && drag?.kind === 'pull'
      let [stiff, damp] = [95, 13]
      if (isPulled) {
        to.x += drag!.dx
        to.y += drag!.dy
        ;[stiff, damp] = [420, 34]
      } else if (isMain && flight) {
        const k = ease(clamp(flight.done / 0.5, 0, 1))
        to.x = mix(places.front.x, places.width / 2, k) + Math.sin(time * 5) * 9 * k
        to.y = mix(places.front.y - places.kite * 0.35, places.height * 0.45, k)
        to.size = mix(1, 0.66, k)
        ;[stiff, damp] = [150, 17]
      } else if (isMain && dip) {
        to.x += Math.sin(time * 31) * 1.6
        to.y += dip + Math.sin(time * 27) * 1.3
        ;[stiff, damp] = [190, 19]
      } else if (isMain && showsHint()) {
        const pulls = between((time % HINT_ROUND) / HINT_ROUND, 0.2, 0.52)
        if (pulls < 1) to.y += 62 * Math.sin((pulls * Math.PI) / 2)
      } else if (flight) {
        to.y += flight.climbed * 1.15
        ;[stiff, damp] = [400, 38]
      }
      const near = isMain ? 1 : 0.6
      to.x += side * 5 * near
      to.y += lift * 4.5 * near
      kite.vx += ((to.x - kite.x) * stiff - kite.vx * damp) * dt
      kite.vy += ((to.y - kite.y) * stiff - kite.vy * damp) * dt
      kite.vsize += ((to.size - kite.size) * 120 - kite.vsize * 17) * dt
      kite.x += kite.vx * dt
      kite.y += kite.vy * dt
      kite.size += kite.vsize * dt
      const lean = clamp(kite.vx * 0.0011, -0.42, 0.42) + side * 0.035 - (isPulled ? drag!.dx * 0.0022 : 0)
      kite.vturn += ((lean - kite.turn) * 130 - kite.vturn * 13) * dt
      kite.turn += kite.vturn * dt
    })
    tail.step(dt, endOf(main()), { time, side, rising: flight ? clamp(flight.done * 4, 0, 1) : 0 })
  }

  const showsHint = () => isHinting && mode === 'home' && !drag && time > hintFrom

  function draw() {
    const { width, height, kite: big } = places
    for (const { element, x, y, size, turn, vx, vy, away } of kites) {
      element.classList.toggle('is-front', Math.abs(away) < 0.5)
      const [tiltX, tiltY] = [clamp(vy * 0.035, -26, 26), clamp(vx * 0.04, -30, 30)]
      element.style.transform =
        `translate(${(x - big / 2).toFixed(1)}px, ${(y - big / 2).toFixed(1)}px) perspective(${Math.round(big * 3)}px) ` +
        `rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg) rotate(${turn.toFixed(3)}rad) scale(${Math.max(size, 0.01).toFixed(3)})`
      element.style.visibility = x < -big * 0.6 || x > width + big * 0.5 ? 'hidden' : ''
    }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0)
    pen.clearRect(0, 0, width, height)
    pen.lineCap = 'round'
    drawString()
    tail.draw(pen)
    drawHand()
    if (flight) drawFlight(flight)
  }

  /** From the middle of the kite to the hand of the boy. It hangs through when the kite comes near. */
  function drawString() {
    if (!onScreen.hand) return
    const kite = main()
    const { x, y } = onScreen.hand
    const down = y + (flight?.climbed ?? 0)
    const rest = Math.hypot(places.front.x - x, places.front.y - y)
    const loose = clamp((rest * 1.05 - Math.hypot(kite.x - x, kite.y - down)) / rest, 0, 0.5)
    const bendX = mix(kite.x, x, 0.55) - loose * 150 - 8
    const bendY = mix(kite.y, down, 0.55) + 14 + loose * 95 + Math.sin(time * 2.2) * 2.5
    pen.lineWidth = 2.2
    pen.strokeStyle = '#fff4dd'
    pen.beginPath()
    pen.moveTo(kite.x, kite.y)
    pen.quadraticCurveTo(bendX, bendY, x, down)
    pen.stroke()
  }

  /** It comes near, presses the middle of the button, pulls the kite down and lets go. */
  function drawHand() {
    const isShown = showsHint()
    hand.hidden = !isShown
    if (!isShown) return
    const round = (time % HINT_ROUND) / HINT_ROUND
    const off = round < 0.2 ? 1 - ease(between(round, 0.06, 0.19)) : ease(between(round, 0.52, 0.68))
    const ring = between(round, 0.18, 0.38)
    const { x, y, turn } = main()
    const down = places.kite * 0.245
    hand.style.transform = `translate(${x - Math.sin(turn) * down + off * 26}px, ${y + Math.cos(turn) * down + off * 34}px)`
    const [circle, glove] = [hand.firstElementChild as HTMLElement, hand.lastElementChild as SVGElement]
    glove.style.transform = `rotate(-22deg) scale(${0.92 + off * 0.1})`
    circle.style.transform = `scale(${0.3 + ring * 1.1})`
    circle.style.opacity = ring > 0 && ring < 1 ? `${1 - ring}` : '0'
  }

  function drawFlight({ done, climbed, isCovered }: NonNullable<typeof flight>) {
    const { width, height, kite: big } = places
    const drop = `translateY(${(climbed * VILLAGE).toFixed(1)}px)`
    heaven.style.transform = drop
    if (village) village.style.transform = isCovered ? '' : drop
    const speed = Math.sin(clamp(done / 0.8, 0, 1) * Math.PI)
    for (const { element, cloud } of clouds) {
      const { x, y, near, size } = cloud
      const long = size * (1 + speed * 0.16 * near) // they get longer when the kite is fast
      element.style.transform = `translate(${((x - 0.5) * width * 1.5 + width / 2).toFixed(0)}px, ${(climbed * near - y * height).toFixed(1)}px) scale(${size}, ${long.toFixed(2)})`
    }
    const opened = between(done, OPENS, 1)
    if (!opened) return
    const k = opened ** 3 * (3 - 2 * opened)
    const kite = main()
    const radius = mix(big * 0.5 * kite.size, (width + height) * 0.72, k)
    const [x, y] = [mix(kite.x, width / 2, k), mix(kite.y, height / 2, k)]
    const window = [[0, -1], [1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => [x + dx * radius, y + dy * radius])
    const around = [[0, 0], [width, 0], [width, height], [0, height], [0, 0]]
    layer.style.clipPath = `polygon(evenodd, ${[...around, ...window].map((corner) => corner.map((n) => `${n.toFixed(1)}px`).join(' ')).join(', ')})`
    pen.lineWidth = 2 * (5 + big * 0.05) // the inner half is cut away
    pen.strokeStyle = '#571a17'
    pen.beginPath()
    window.forEach(([x, y]) => pen.lineTo(x, y))
    pen.stroke()
  }

  let request = 0
  let before = performance.now()
  let left = 0
  function loop(now: number) {
    request = requestAnimationFrame(loop)
    const frame = (now - before) / 1000
    const dt = clamp(frame, 0, 0.05)
    before = now
    watchPace(frame)
    for (left += dt; left > STEP; left -= STEP) step(STEP)
    if (!drag && at !== goal) {
      at += (goal - at) * (1 - Math.exp(-dt * 9))
      if (Math.abs(goal - at) < 0.004) at = goal
      if (at === goal) tellFront()
    }
    const landed = tail.land(dt)
    if (landed) events.onLanded(landed)
    if (flight && flyOn(flight, dt)) return
    draw()
  }

  /** Gives true when the flight is over. */
  function flyOn(now: NonNullable<typeof flight>, dt: number) {
    // The scene may need a moment. The kite waits for it in the sky.
    now.done = Math.min(now.done + dt / FLIGHT_SECONDS, isSceneReady ? 1 : OPENS)
    now.climbed = places.height * CLIMB * ease(clamp(now.done / 0.86, 0, 1))
    if (!now.isCovered && now.done >= COVERED) {
      now.isCovered = true
      now.covered()
    }
    if (now.done < 1) return false
    stop()
    events.onOver()
    return true
  }

  /** On a phone that stays slow there are fewer clouds, a smaller canvas and a sky that rests. A long stop only means that the page was away. */
  function watchPace(frame: number) {
    if (frame > 0.3 || pace.isSlow || mode !== 'home') return
    slow = slow * 0.95 + (frame > 0.024 ? 0.05 : 0)
    if (slow < 0.55) return
    pace.isSlow = true
    layer.classList.add('is-light')
    village?.classList.add('is-light')
    measure()
  }

  function tellFront() {
    if (told === goal) return
    told = goal
    events.onFront(wrap(goal))
  }

  function press(kite: number) {
    if (mode !== 'home') return
    if (!isFront(kite)) return go(1)
    tellFront()
    events.onPress()
  }
  function go(by: number) {
    goal += by
    hintFrom = time + HINT_AGAIN
  }

  function onDown(event: PointerEvent) {
    const kite = elements.findIndex((element) => element.contains(event.target as Node))
    if (kite < 0 || mode !== 'home' || drag) return
    drag = { kite, x: event.clientX, y: event.clientY, from: at, dx: 0, dy: 0, far: 0 }
    try {
      elements[kite].setPointerCapture(event.pointerId)
    } catch {
      // The finger is gone already.
    }
  }
  function onMove(event: PointerEvent) {
    if (!drag) return
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y]
    const far = Math.hypot(dx, dy)
    if (!drag.kind) {
      if (far <= STARTS_TO_MOVE) return
      const isAcross = Math.abs(dx) > Math.abs(dy) * 1.15 && count > 1
      drag.kind = isAcross || !isFront(drag.kite) ? 'swipe' : 'pull'
      hintFrom = time + HINT_AGAIN
    }
    drag.far = far
    if (drag.kind === 'swipe') {
      drag.dx = dx
      at = drag.from - clamp(dx / (places.width * 0.8), count > 2 ? -1 : -0.12, 1)
      return
    }
    // The further it is pulled, the harder it gets.
    const pull = (125 * (1 - Math.exp(-far / 130))) / far
    drag.dx = dx * pull
    drag.dy = dy * pull
    if (drag.ticked || far <= PULLED) return
    drag.ticked = true
    navigator.vibrate?.(12)
  }
  function onUp({ type }: PointerEvent) {
    if (!drag) return
    const { kite, kind, dx, far } = drag
    drag = undefined
    if (type === 'pointercancel') return
    if (!kind || (kind === 'pull' && far > PULLED)) return press(kite)
    if (kind !== 'swipe') return
    if (dx < -SWIPED) go(1)
    else if (dx > SWIPED) go(count > 2 ? -1 : 1)
  }
  /** A press of a key. Fingers and the mouse come as pointers. */
  function onClick(event: MouseEvent) {
    if (event.detail === 0) press(elements.findIndex((element) => element.contains(event.target as Node)))
  }

  function resize() {
    if (flight) return
    measure()
    tail = makeTail(marks, places, endOf(main()))
  }

  layer.addEventListener('pointerdown', onDown)
  layer.addEventListener('pointermove', onMove)
  layer.addEventListener('pointerup', onUp)
  layer.addEventListener('pointercancel', onUp)
  layer.addEventListener('click', onClick)
  addEventListener('resize', resize)
  request = requestAnimationFrame(loop)

  function stop() {
    cancelAnimationFrame(request)
    removeEventListener('resize', resize)
    if (village) village.style.transform = ''
    if (current === air) current = undefined
  }

  const air = {
    stop,
    /** Brings this kite to the front. */
    show(kite: number) {
      if (!isFront(kite)) goal += awayFrom(goal, kite, count)
      told = goal
    },
    /** Nothing can be pressed while it waits. */
    rest(isResting: boolean) {
      if (mode === 'fly') return
      mode = isResting ? 'wait' : 'home'
      if (!isResting) dip = 0
    },
    dip() {
      mode = 'wait'
      dip = DIP
    },
    hint(isOn: boolean) {
      isHinting = isOn
      hintFrom = time + 1.5
    },
    /** Flowers, and maybe the next bud. Without any there is no tail. */
    hang(next: Drawing[], landsAt?: number) {
      marks = next
      measure()
      tail = makeTail(marks, places, endOf(main()), landsAt)
    },
    fly() {
      mode = 'fly'
      dip = 0
      layer.classList.add('is-flying')
      return new Promise<void>((covered) => {
        flight = { done: 0, climbed: 0, covered, isCovered: false }
      })
    },
    /** The scene of the story is behind the sky, so the kite may open. */
    sceneIsReady() {
      isSceneReady = true
    },
  }
  current = air
  return air
}
export { FLOWER_LANDS_MS }
