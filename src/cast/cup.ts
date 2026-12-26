import { Builder } from '../world/builder'

/** A small clay cup of tea. */
export function cupShape() {
  const b = new Builder()
  b.cylinder([0, 0, 0], 0.034, 0.048, 0.09, 'geru', { sides: 8 })
  return b.build()
}
