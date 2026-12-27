import { readyWorld } from './matchday'

export function saveV56() {
  const w = readyWorld()
  w.version = 56
  w.engineVersion = '0.68.0'
  delete w.office!.signature
  return w
}
