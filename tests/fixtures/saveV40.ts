import { readyWorld } from './matchday'

export function saveV40() {
  const w = readyWorld(2026)
  w.version = 40
  w.engineVersion = '0.51.0'
  delete w.office!.duo
  return w
}
