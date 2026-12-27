import { Pages } from '../../pages'
import type { Scene } from '../scene'
import { stageHome } from './actors'
import { shootHome } from './camera'

export const home: Scene = {
  Screen: Pages,
  stage: stageHome,
  shoot: shootHome,
}
