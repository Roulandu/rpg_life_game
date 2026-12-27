import { playToKeyMoments } from './matchday'

export function saveV38() {
  const { world } = playToKeyMoments()
  world.engineVersion = '0.49.0'
  world.version = 38
  delete world.office!.behavior
  return world
}
