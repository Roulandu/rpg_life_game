import { readyWorld } from './matchday'

export function legacyCareer(version: 13 | 14) {
  const w = readyWorld(42)
  w.version = version
  w.engineVersion = '0.18.0'
  delete w.finance.debt
  if (version === 13) delete w.retiredPlayers
  w.finance.balance = -42000
  return w
}
