import type { Scene } from '../scene'
import { stageHome } from './actors'
import { shootHome } from './camera'
import { HomeScreen } from './HomeScreen'

export const home: Scene = {
  Screen: HomeScreen,
  stage: stageHome,
  shoot: (shot, now, _dt, isTall) => shootHome(shot, now, isTall),
}
