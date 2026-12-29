import type { ReactNode } from 'react'

/** One tail holds a week of flowers. */
export const WEEK = 7

export const RINGS = [
  { petals: 14, length: 40, width: 15, color: '#f07f13' },
  { petals: 12, length: 30, width: 14, color: '#ffa01f' },
  { petals: 9, length: 20, width: 12, color: '#ffc341' },
]
export const petal = (l: number, w: number) =>
  [
    `M0,0 C${-w * 0.9},${-l * 0.45} ${-w * 0.75},${-l * 1.02} ${-w * 0.28},${-l * 1.08}`,
    `L0,${-l * 0.98} L${w * 0.28},${-l * 1.08}`,
    `C${w * 0.75},${-l * 1.02} ${w * 0.9},${-l * 0.45} 0,0Z`,
  ].join(' ')

/** One piece of a drawing. The pages show it as svg, and the tail of the kite paints it on its canvas. */
type Piece = { d: string; fill?: string; stroke?: string; line?: number; turn?: number; down?: number }
export type Drawing = { pieces: Piece[]; /** Half of its width and height. */ half: number }

const LEAF_EDGE = '#2c5a37'

export const FLOWER: Drawing = {
  half: 46,
  pieces: [
    ...RINGS.flatMap(({ petals, length, width, color }, ring) =>
      Array.from({ length: petals }, (_, i) => ({
        d: petal(length, width),
        turn: (i / petals) * 360 + ring * 13,
        fill: color,
        stroke: 'rgba(110,30,20,.28)',
      })),
    ),
    { d: 'M-9,0 a9,9 0 1 0 18,0 a9,9 0 1 0 -18,0', fill: '#e06a10' },
  ],
}

/** A stem, two leaves and a green cup, with the tips of the petals looking out. */
function makeBud(tips: { turn: number; color: string }[], length: number): Drawing {
  const [side, top, middle] = [length, length - 1.4, length + 1]
  const tip = `M0,0 C-5,-8 -5.6,-17 -3,-${side} L-1.2,-${top} L0,-${middle} L1.2,-${top} L3,-${side} C5.6,-17 5,-8 0,0Z`
  return {
    half: 18,
    pieces: [
      { d: 'M0,16 V7', stroke: LEAF_EDGE, line: 3 },
      {
        d: 'M0,14 C-5,15 -10,12 -12,6.5 C-6,6 -1.5,8.5 0,14Z M0,14 C5,15 10,12 12,6.5 C6,6 1.5,8.5 0,14Z',
        fill: '#6aa84f', stroke: LEAF_EDGE, line: 1.3,
      },
      ...tips.map(({ turn, color }) => ({ d: tip, turn, down: 4, fill: color, stroke: '#a8430f' })),
      {
        d: 'M0,10 C-6,10 -8.6,6 -8.2,-4.5 L-4.8,-.5 L-2.6,-6 L0,-1 L2.6,-6 L4.8,-.5 L8.2,-4.5 C8.6,6 6,10 0,10Z',
        fill: '#4f9a55', stroke: LEAF_EDGE, line: 1.4,
      },
      { d: 'M-3.6,1.5 Q-3.8,6 -1.6,8.6 M3.6,1.5 Q3.8,6 1.6,8.6', stroke: 'rgba(44,90,55,.6)' },
    ],
  }
}
const [OUTER, MIDDLE, INNER] = RINGS.map(({ color }) => color)
const INSIDE = [{ turn: -17, color: MIDDLE }, { turn: 17, color: MIDDLE }, { turn: 0, color: INNER }]
/** The next one to open shows more of its petals than those after it. */
export const NEXT_BUD = makeBud([{ turn: -34, color: OUTER }, { turn: 34, color: OUTER }, ...INSIDE], 20)
export const LATER_BUD = makeBud(INSIDE, 18)

/** A drawing for inside an svg. */
export const Pieces = ({ of }: { of: Drawing }): ReactNode =>
  of.pieces.map(({ d, fill = 'none', stroke, line, turn = 0, down = 0 }, i) => (
    <path
      key={i}
      d={d}
      fill={fill}
      stroke={stroke}
      strokeWidth={line}
      strokeLinecap="round"
      strokeLinejoin="round"
      transform={`translate(0 ${down}) rotate(${turn})`}
    />
  ))

/** A drawing as a picture, 1em big. */
const Picture = ({ of }: { of: Drawing }) => (
  <svg viewBox={`${-of.half} ${-of.half} ${of.half * 2} ${of.half * 2}`} width="1em" height="1em" aria-hidden>
    <Pieces of={of} />
  </svg>
)

export const FlowerIcon = () => <Picture of={FLOWER} />
/** A day or a scene that is still to come. */
export const BudIcon = ({ isNext }: { isNext?: boolean }) => <Picture of={isNext ? NEXT_BUD : LATER_BUD} />

/** An open flower with a small green tick: this is done for today. */
export const DoneIcon = () => (
  <svg viewBox="-46 -46 92 92" width="1em" height="1em" aria-hidden>
    <Pieces of={FLOWER} />
    <g transform="translate(27 26)">
      <circle r="18" fill="#2f8f4e" stroke="#fffaf0" strokeWidth="5" />
      <path d="M-8,0 L-2,6 L8,-6" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </svg>
)

/** The same as text, for a flower that flies over the page. */
export const drawingAsText = ({ pieces, half }: Drawing, size: number) =>
  `<svg viewBox="${-half} ${-half} ${half * 2} ${half * 2}" width="${size}" height="${size}">${pieces
    .map(({ d, fill = 'none', stroke = 'none', turn = 0 }) => `<path d="${d}" fill="${fill}" stroke="${stroke}" transform="rotate(${turn})"/>`)
    .join('')}</svg>`

/** The same on a canvas, `size` pixels big in both directions. */
export function paintDrawing({ pieces, half }: Drawing, size: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const pen = canvas.getContext('2d')!
  pen.lineCap = pen.lineJoin = 'round'
  for (const { d, fill, stroke, line = 1, turn = 0, down = 0 } of pieces) {
    const scale = size / (half * 2)
    pen.setTransform(scale, 0, 0, scale, size / 2, size / 2)
    pen.translate(0, down)
    pen.rotate((turn * Math.PI) / 180)
    const shape = new Path2D(d)
    if (fill) {
      pen.fillStyle = fill
      pen.fill(shape)
    }
    if (stroke) {
      pen.strokeStyle = stroke
      pen.lineWidth = line
      pen.stroke(shape)
    }
  }
  return canvas
}
