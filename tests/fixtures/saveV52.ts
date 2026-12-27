import { readyWorld } from './matchday'

export function saveV52() {
  const w = readyWorld()
  w.version = 52
  w.engineVersion = '0.64.0'
  delete w.office!.challenges
  return w
}
