import { readyWorld } from './matchday'

export function saveV57() {
  const w = readyWorld()
  w.version = 57
  w.engineVersion = '0.69.0'
  delete w.office!.foundation
  return w
}
