import Phaser from 'phaser'
import { useEffect, useRef } from 'react'

const START = { x: 120, y: 190 }

/** A plain circle stands in for the crow until the real art exists. */
class StageScene extends Phaser.Scene {
  private shape!: Phaser.GameObjects.Arc

  create() {
    this.add.line(0, 0, 0, START.y + 20, 1440, START.y + 20, 0x999999)
    this.shape = this.add.circle(START.x, START.y, 20, 0x333333)
  }

  fly() {
    this.tweens.add({ targets: this.shape, x: 560, y: 50, duration: 900, ease: 'Sine.easeOut' })
  }

  reset() {
    this.tweens.killAll()
    this.shape.setPosition(START.x, START.y)
  }
}

export type StageHandle = Pick<StageScene, 'fly' | 'reset'>

export function Stage({ onReady }: { onReady: (stage: StageHandle) => void }) {
  const holder = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const scene = new StageScene('stage')
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: holder.current!,
      width: 720,
      height: 240,
      backgroundColor: '#ffffff',
      banner: false,
      audio: { noAudio: true },
      scene,
    })
    onReady(scene)
    return () => game.destroy(true)
  }, [onReady])

  return <div ref={holder} />
}
