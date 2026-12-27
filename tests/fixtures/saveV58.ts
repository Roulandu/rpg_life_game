import { readyWorld } from './matchday'

export function saveV58() {
  const w = readyWorld()
  w.version = 58
  w.engineVersion = '0.70.0'
  delete w.office!.wall
  return w
}
