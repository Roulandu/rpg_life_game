import { readyWorld } from './matchday'

export function saveV41() {
  const w = readyWorld(42)
  w.version = 41
  w.engineVersion = '0.52.0'
  delete w.office!.scouting
  return w
}
