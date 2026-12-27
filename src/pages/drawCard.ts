import { ADDRESS, PRODUCT_NAME } from '../product'
import { petal, RINGS, WEEK } from '../ui/Toran'
import backUrl from './pictures/card-back.webp'

const WIDTH = 1080
const HEIGHT = 1350
const EDGE = 60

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

function drawLeaf(pen: Pen, place: Place) {
  const shape = new Path2D('M0,0 C8,8 8,24 0,35 C-8,24 -8,8 0,0Z M0,3 V30')
  at(pen, place, () => {
    pen.fillStyle = '#3f8a4d'
    pen.strokeStyle = '#235c34'
    pen.lineWidth = 1.5
    pen.fill(shape)
    pen.stroke(shape)
  })
}

/** Draws a hanging string, and gives back how low it hangs at any place. */
function drawString(pen: Pen, top: number, sag: number, thick: number) {
  pen.strokeStyle = '#571a17'
  pen.lineWidth = thick
  pen.beginPath()
  pen.moveTo(0, top)
  pen.quadraticCurveTo(WIDTH / 2, top + sag * 2, WIDTH, top)
  pen.stroke()
  return (x: number) => top + sag * (1 - (2 * (x / WIDTH) - 1) ** 2)
}

/** The garland of the first screen: this week's flowers, and full weeks above it. */
function drawGarland(pen: Pen, days: number) {
  const fullWeeks = Math.floor((days - 1) / WEEK)
  for (let row = 0; row < Math.min(fullWeeks, 2); row++) {
    const yAt = drawString(pen, 26 - row * 20, 42, 8)
    for (let i = 0; i < 27; i++) {
      const x = (WIDTH * (i + 0.5)) / 27
      drawFlower(pen, { x, y: yAt(x), size: 0.47, turn: i * 0.4 })
    }
  }
  const yAt = drawString(pen, 40, 92, 9)
  for (let i = 0; i <= WEEK; i++) {
    const x = (WIDTH * i) / WEEK
    for (const side of [-1, 1]) drawLeaf(pen, { x: x + side * 11, y: yAt(x), size: 2.7, turn: side * -0.24 })
  }
  for (let i = 0; i < WEEK; i++) {
    const x = (WIDTH * (i + 0.5)) / WEEK
    if (i < days - fullWeeks * WEEK) drawFlower(pen, { x, y: yAt(x) + 38, size: 1.5, turn: i * 0.54 })
    else drawLeaf(pen, { x, y: yAt(x) + 4, size: 1.9 })
  }
}

const font = (size: number, weight = 800) => `${weight} ${size}px 'Baloo 2'`

function write(pen: Pen, text: string, x: number, y: number, size: number, color: string, weight = 800) {
  pen.font = font(size, weight)
  pen.fillStyle = color
  pen.fillText(text, x, y)
  return pen.measureText(text).width
}

/** Big words with a dark edge, like the name on the first screen. */
function writeBig(pen: Pen, text: string, x: number, y: number, size: number, color: string, edge = 0.16) {
  pen.font = font(size)
  pen.lineJoin = 'round'
  pen.lineWidth = size * edge
  pen.strokeStyle = '#571a17'
  pen.strokeText(text, x, y + size * 0.05)
  pen.strokeText(text, x, y)
  return write(pen, text, x, y, size, color)
}

/** A long line gets smaller letters, so it always fits. */
function drawBubble(pen: Pen, sentence: string) {
  const inside = 54
  const most = WIDTH - 2 * (EDGE + inside)
  pen.font = font(78)
  const full = pen.measureText(sentence).width
  const size = Math.min(78, (78 * most) / full)
  const wide = Math.max(Math.min(full, most), 420) + 2 * inside
  const y = 1010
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
  shade.addColorStop(0, 'rgba(87,26,23,.12)')
  shade.addColorStop(0.45, 'rgba(87,26,23,0)')
  shade.addColorStop(0.7, 'rgba(58,20,38,0)')
  shade.addColorStop(1, 'rgba(58,20,38,.72)')
  pen.fillStyle = shade
  pen.fillRect(0, 0, WIDTH, HEIGHT)

  drawGarland(pen, days)
  const after = 66 + writeBig(pen, `${days}`, 66, 520, 300, '#ffc53d', 0.11) + 34
  writeBig(pen, days === 1 ? 'day' : 'days', after, 432, 96, '#fff4dd')
  writeBig(pen, 'of speaking', after, 516, 62, '#fff4dd')
  writeBig(pen, 'English', after, 584, 62, '#fff4dd')
  if (sentence) drawBubble(pen, sentence)
  const name = write(pen, PRODUCT_NAME, EDGE, 1288, 44, '#fff')
  write(pen, ADDRESS, EDGE + name + 26, 1286, 34, '#ffd99a', 600)

  return new Promise<Blob>((done, fail) => {
    canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('could not make the card'))), 'image/png')
  })
}
