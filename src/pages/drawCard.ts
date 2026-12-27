import { PRODUCT_NAME } from '../product'
import { petal, RINGS, WEEK } from '../ui/Flower'
import { MARIGOLD_KITE } from '../ui/Kite'
import backUrl from './pictures/card-back.webp'

const WIDTH = 1080
const HEIGHT = 1350
const EDGE = 60
const DARK = '#571a17'

type Pen = CanvasRenderingContext2D
type Place = { x: number; y: number; size: number; turn?: number }

/** Draws something around its own middle, then puts the pen back. */
function at(pen: Pen, { x, y, size, turn = 0 }: Place, draw: () => void) {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  pen.scale(size, size)
  draw()
  pen.restore()
}

function drawFlower(pen: Pen, place: Place) {
  at(pen, place, () => {
    pen.strokeStyle = 'rgba(110,30,20,.28)'
    pen.lineWidth = 1
    RINGS.forEach(({ petals, length, width, color }, ring) => {
      const shape = new Path2D(petal(length, width))
      pen.fillStyle = color
      for (let i = 0; i < petals; i++) {
        at(pen, { x: 0, y: 0, size: 1, turn: (i / petals) * Math.PI * 2 + ring * 0.23 }, () => {
          pen.fill(shape)
          pen.stroke(shape)
        })
      }
    })
    pen.fillStyle = '#e06a10'
    pen.beginPath()
    pen.arc(0, 0, 9, 0, Math.PI * 2)
    pen.fill()
  })
}

/** Where the flowers hang on the tail, from the kite down. */
const ON_TAIL = [[450, 818], [395, 862], [322, 880], [258, 926], [184, 924], [112, 926], [44, 948]]

/** The string goes to his hand. The tail carries this week's flowers, and buds for the days to come. */
function drawStringAndTail(pen: Pen, days: number) {
  pen.strokeStyle = '#fff4dd'
  pen.lineWidth = 6
  pen.stroke(new Path2D('M430,420 Q760,560 948,722'))
  pen.strokeStyle = DARK
  pen.lineWidth = 9
  pen.stroke(new Path2D('M455,770 C470,900 330,850 300,900 C270,960 130,900 40,950'))
  const open = ((days - 1) % WEEK) + 1
  ON_TAIL.forEach(([x, y], i) => {
    if (i < open) return drawFlower(pen, { x, y, size: 1.02, turn: i * 0.54 })
    pen.fillStyle = '#4f8a58'
    pen.strokeStyle = '#2c5a37'
    pen.lineWidth = 4
    pen.beginPath()
    pen.ellipse(x, y, 20, 28, 0, 0, Math.PI * 2)
    pen.fill()
    pen.stroke()
  })
}

/** The kite of the first screen with the count on it. Its paper is 100 wide, like in Kite.tsx. */
function drawKite(pen: Pen, days: number) {
  const { left, low, light, shade } = MARIGOLD_KITE
  at(pen, { x: 430, y: 400, size: 7.44, turn: -0.07 }, () => {
    pen.lineJoin = 'round'
    pen.lineWidth = 1.2
    const fringe = new Path2D('M0,46 L-11,62 H11Z')
    pen.fillStyle = low
    pen.fill(fringe)
    pen.strokeStyle = DARK
    pen.stroke(fringe)
    const folds = { 'M0,-50 V0 H-50Z': left, 'M0,-50 L50,0 H0Z': light, 'M-50,0 H0 V50Z': low, 'M50,0 L0,50 V0Z': shade }
    for (const [fold, color] of Object.entries(folds)) {
      pen.fillStyle = color
      pen.fill(new Path2D(fold))
    }
    pen.strokeStyle = 'rgba(87,26,23,.4)'
    pen.stroke(new Path2D('M-50,0 Q0,-44 50,0 M0,-50 V50'))
    pen.strokeStyle = DARK
    pen.lineWidth = 1.9
    pen.stroke(new Path2D('M0,-50 L50,0 L0,50 L-50,0Z'))
  })
  at(pen, { x: 430, y: 400, size: 1, turn: -0.07 }, () => {
    pen.textAlign = 'center'
    writeBig(pen, `${days}`, 42, 300, 0.12)
    writeBig(pen, days === 1 ? 'day of speaking' : 'days of speaking', 118, 66, 0.2)
    writeBig(pen, 'English', 190, 76, 0.2)
  })
}

const font = (size: number, weight = 800) => `${weight} ${size}px 'Baloo 2'`

function write(pen: Pen, text: string, x: number, y: number, size: number, color: string, weight = 800) {
  pen.font = font(size, weight)
  pen.fillStyle = color
  pen.fillText(text, x, y)
}

/** Big words with a dark edge, on the middle line of the kite. */
function writeBig(pen: Pen, text: string, y: number, size: number, edge: number) {
  pen.font = font(size)
  pen.lineJoin = 'round'
  pen.lineWidth = size * edge
  pen.strokeStyle = DARK
  pen.strokeText(text, 0, y)
  write(pen, text, 0, y, size, '#fff4dd')
}

/** A long line gets smaller letters, so it always fits. */
function drawBubble(pen: Pen, sentence: string) {
  const inside = 54
  const most = WIDTH - 2 * (EDGE + inside)
  pen.font = font(78)
  const full = pen.measureText(sentence).width
  const size = Math.min(78, (78 * most) / full)
  const wide = Math.max(Math.min(full, most), 420) + 2 * inside
  const y = 1020
  const high = 190
  pen.fillStyle = '#7d2a1f'
  pen.beginPath()
  pen.roundRect(EDGE, y + 13, wide, high, 48)
  pen.fill()
  pen.fillStyle = '#fff4dd'
  pen.beginPath()
  pen.roundRect(EDGE, y, wide, high, 48)
  pen.moveTo(EDGE + wide - 170, y + 4)
  pen.lineTo(EDGE + wide - 66, y - 62)
  pen.lineTo(EDGE + wide - 86, y + 4)
  pen.fill()
  write(pen, 'I said', EDGE + inside, y + 66, 38, '#8a5a4c', 600)
  write(pen, sentence, EDGE + inside, y + 146, size, '#3b1720')
}

/** Not decode(), which waits for a busy graphics chip. Without the picture the card is still a card. */
const openBack = () =>
  new Promise<HTMLImageElement | undefined>((done) => {
    const image = new Image()
    image.onload = () => done(image)
    image.onerror = () => done(undefined)
    image.src = backUrl
  })

/** The picture a grown-up shares, as a png. Never a name, a face or a voice of the child. */
export async function drawCard(days: number, sentence?: string) {
  const [back] = await Promise.all([
    openBack(),
    document.fonts.load(font(40), 'A'),
    document.fonts.load(font(40, 600), 'A'),
  ])
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT })
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#7d2a1f'
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  if (back) pen.drawImage(back, 0, 0, WIDTH, HEIGHT)
  const shade = pen.createLinearGradient(0, 0, 0, HEIGHT)
  shade.addColorStop(0.7, 'rgba(58,20,38,0)')
  shade.addColorStop(1, 'rgba(58,20,38,.72)')
  pen.fillStyle = shade
  pen.fillRect(0, 0, WIDTH, HEIGHT)

  drawStringAndTail(pen, days)
  drawKite(pen, days)
  if (sentence) drawBubble(pen, sentence)
  write(pen, PRODUCT_NAME, EDGE, 1298, 44, '#fff')

  return new Promise<Blob>((done, fail) => {
    canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('could not make the card'))), 'image/png')
  })
}
