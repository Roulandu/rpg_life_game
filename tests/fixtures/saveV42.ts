import { readyWorld } from './matchday'

export function saveV42() {
  const w = readyWorld()
  w.version = 42
  w.engineVersion = '0.54.0'
  delete w.office!.coaching
  return w
}
