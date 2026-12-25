import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace, type Vector3 } from 'three'

/** A painted word that floats in the scene and always faces the camera. */
export class Sign {
  sprite: Sprite
  private wide: number

  constructor(text: string, color: string, size = 110) {
    const canvas = paintWord(text, color, size)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    this.sprite = new Sprite(
      new SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
    )
    this.sprite.renderOrder = 6
    this.wide = canvas.width / canvas.height
    this.hide()
  }

  show(position: Vector3, height: number, opacity = 1) {
    this.sprite.visible = height > 0.01 && opacity > 0.01
    this.sprite.position.copy(position)
    this.sprite.scale.set(height * this.wide, height, 1)
    this.sprite.material.opacity = opacity
  }

  hide() {
    this.sprite.visible = false
  }
}

function paintWord(text: string, color: string, size: number) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  const font = `800 ${size}px 'Baloo 2'`
  context.font = font
  canvas.width = context.measureText(text).width + 70
  canvas.height = size * 1.45

  context.font = font // changing the size cleared it
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  const x = canvas.width / 2
  const y = canvas.height / 2 + size * 0.06
  const outline = (style: string, width: number, down = 0) => {
    context.strokeStyle = style
    context.lineWidth = width
    context.strokeText(text, x, y + down)
  }
  outline('#571a17', 34, 9)
  outline('#571a17', 34)
  outline('#fff4dd', 14)
  context.fillStyle = color
  context.fillText(text, x, y)
  return canvas
}
