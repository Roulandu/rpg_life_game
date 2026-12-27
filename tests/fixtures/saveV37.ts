import { playToKeyMoments } from './matchday'

export function saveV37() {
  const { world, report } = playToKeyMoments()
  world.version = 37
  world.engineVersion = '0.48.0'
  for (const m of report.keyMoments!) delete m.sequence
  return world
}
