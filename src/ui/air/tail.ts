import { paintDrawing, type Drawing } from '../Flower'
import { between, clamp, ease, mix, type Spot } from './numbers'
import type { Places } from './places'

/** From the story's end until the new flower is on the tail. */
export const FLOWER_LANDS_MS = 1500

type Knot = Spot & { wasX: number; wasY: number }
type Wind = { time: number; side: number; /** 0 at home, 1 when the kite flies up and the tail hangs straight down. */ rising: number }

/** Each drawing is painted once and then only stamped. */
const PAINTED_PX = 224
const painted = new Map<Drawing, HTMLCanvasElement>()
function pictureOf(drawing: Drawing) {
  if (!painted.has(drawing)) painted.set(drawing, paintDrawing(drawing, PAINTED_PX))
  return painted.get(drawing)!
}

/**
 * The tail of the kite: a rope of knots that the wind moves, with a flower for each day. The more days, the longer it is, so
 * the flowers never touch each other.
 */
export function makeTail(marks: Drawing[], places: Places, kiteEnd: Spot, landsAt?: number) {
  const { way, length, lowest, leftmost } = places.tail
  const isLarge = places.kite > 300
  const gap = Math.min(isLarge ? 50 : 42, length / (marks.length + 0.35))
  const size = Math.min(isLarge ? 40 : 33, gap * 0.84)
  const knots: Knot[] = marks.length
    ? Array.from({ length: marks.length + 2 }, (_, i) => {
        const [x, y] = [kiteEnd.x + way.x * gap * i, kiteEnd.y + way.y * gap * i]
        return { x, y, wasX: x, wasY: y }
      })
    : []
  const spots: Spot[] = []
  let landing = landsAt === undefined ? undefined : { at: landsAt, ms: 0 }

  function step(dt: number, end: Spot, { time, side, rising }: Wind) {
    if (!knots.length) return
    const dx = mix(way.x, 0, rising)
    const dy = mix(way.y, 1, rising)
    const pull = 620 + rising * 900
    const flutter = rising ? 520 : 170 + Math.abs(side) * 70
    const speed = rising ? 11 : 2.3
    knots.forEach((knot, i) => {
      if (!i) return
      const wave = Math.sin(time * speed - i * 0.85) * flutter * Math.min(1, i / 2.5)
      // It hangs in a bow, not in a straight line.
      const bow = -(1 - rising) * 0.5 * Math.cos((i / Math.max(knots.length - 1, 4)) * Math.PI)
      const ux = dx * Math.cos(bow) - dy * Math.sin(bow)
      const uy = dx * Math.sin(bow) + dy * Math.cos(bow)
      const [goesX, goesY] = [(knot.x - knot.wasX) * 0.965, (knot.y - knot.wasY) * 0.965]
      knot.wasX = knot.x
      knot.wasY = knot.y
      knot.x += goesX + (ux * pull - uy * wave) * dt * dt
      knot.y += goesY + (uy * pull + ux * wave) * dt * dt
      if (rising) return
      if (knot.y > lowest) knot.y -= (knot.y - lowest) * 0.35
      if (i < knots.length - 1 && knot.x < leftmost) knot.x += (leftmost - knot.x) * 0.3
    })
    // The rope never gets longer.
    for (let round = 0; round < 9; round++) {
      Object.assign(knots[0], end)
      for (let i = 1; i < knots.length; i++) {
        const [a, b] = [knots[i - 1], knots[i]]
        const wanted = i === knots.length - 1 ? gap * 0.5 : gap
        const far = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const fix = ((far - wanted) / far) * (i === 1 ? 1 : 0.5)
        const [x, y] = [(b.x - a.x) * fix, (b.y - a.y) * fix]
        b.x -= x
        b.y -= y
        if (i === 1) continue
        a.x += x
        a.y += y
      }
    }
  }

  /** Moves the new flower on its way. Gives its place when it lands. */
  function land(dt: number) {
    if (!landing) return undefined
    landing.ms += dt * 1000
    if (landing.ms < FLOWER_LANDS_MS) return undefined
    const { at } = landing
    landing = undefined
    knots.forEach((knot, i) => {
      if (i > at) knot.wasY -= 5 // the tail feels it
    })
    return spots[at]
  }

  function draw(pen: CanvasRenderingContext2D) {
    if (!knots.length) return
    const last = knots.at(-1)!
    pen.lineWidth = 2.6
    pen.strokeStyle = '#571a17'
    pen.beginPath()
    pen.moveTo(knots[0].x, knots[0].y)
    for (let i = 1; i < knots.length - 1; i++) {
      const [knot, next] = [knots[i], knots[i + 1]]
      pen.quadraticCurveTo(knot.x, knot.y, (knot.x + next.x) / 2, (knot.y + next.y) / 2)
    }
    pen.lineTo(last.x, last.y)
    pen.stroke()
    marks.forEach((_, i) => {
      if (landing?.at !== i) stamp(pen, i)
    })
    if (landing) stamp(pen, landing.at)
  }

  function stamp(pen: CanvasRenderingContext2D, i: number) {
    const [a, b, c] = [knots[i], knots[i + 1], knots[i + 2]]
    let x = (a.x + 2 * b.x + c.x) / 4
    let y = (a.y + 2 * b.y + c.y) / 4
    spots[i] = { x, y }
    let turn = Math.atan2(c.y - a.y, c.x - a.x) - Math.atan2(way.y, way.x)
    if (Math.abs(turn) > Math.PI) turn -= Math.sign(turn) * 2 * Math.PI
    let scale = 1
    if (landing?.at === i) {
      // It opens big in the middle of the screen, and then flies up to its place.
      const done = clamp(landing.ms / FLOWER_LANDS_MS, 0, 1)
      const way = ease(between(done, 0.28, 1))
      const bow = Math.sin(way * Math.PI)
      x = mix(places.width * 0.5, x, way) - bow * places.width * 0.16
      y = mix(places.height * 0.66, y, way) - bow * 40
      scale = done < 0.28 ? 3.4 * (1 - (1 - done / 0.28) ** 3) : mix(3.4, 1, way)
      turn += way * 2 * Math.PI
    }
    const wide = size * scale
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    pen.drawImage(pictureOf(marks[i]), -wide / 2, -wide / 2, wide, wide)
    pen.restore()
  }

  return { step, land, draw }
}
