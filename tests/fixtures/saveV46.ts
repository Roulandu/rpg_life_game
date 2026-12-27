import { readyWorld } from './matchday'

export function saveV46() {
  const w = readyWorld()
  w.version = 46
  w.engineVersion = '0.58.0'
  delete w.office!.celebrations
  return w
}
