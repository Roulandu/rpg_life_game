import { readyWorld } from './matchday'

export function saveV53() {
  const w = readyWorld()
  w.version = 53
  w.engineVersion = '0.65.0'
  delete w.office!.retraining
  return w
}
