import { readyWorld } from './matchday'

export function saveV44() {
  const w = readyWorld()
  w.version = 44
  w.engineVersion = '0.56.0'
  delete w.office!.shirts
  return w
}
