import { Vector3, type Camera } from 'three'

type Spot = { x: number; y: number }

/** Things of the first screens the page needs to find: the string ends in the hand, and a tap can hit a sheep. */
export const inVillage = { hand: new Vector3(), boy: new Vector3(), sheep: [] as Vector3[] }
/** The same, in pixels from the top left. Empty until the boy is there. */
export const onScreen: { hand?: Spot; boy?: Spot; sheep: Spot[] } = { sheep: [] }

const point = new Vector3()

export function findOnScreen(camera: Camera, { width, height }: { width: number; height: number }) {
  if (!inVillage.sheep.length) return
  const find = (place: Vector3): Spot => {
    point.copy(place).project(camera)
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height }
  }
  onScreen.hand = find(inVillage.hand)
  onScreen.boy = find(inVillage.boy)
  onScreen.sheep = inVillage.sheep.map(find)
}
