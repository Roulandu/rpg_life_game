import { readyWorld } from './matchday'

export function saveV45() {
  const w = readyWorld()
  w.version = 45
  w.engineVersion = '0.57.0'
  delete w.office!.nicknames
  return w
}
