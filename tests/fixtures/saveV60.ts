import { careerAction, endSeason } from '../../src/engine'
import { decorated } from './legendWall'
import { readyWorld } from './matchday'

export function saveV60() {
  const w = readyWorld()
  w.version = 60
  w.engineVersion = '0.72.0'
  delete w.office!.heritage
  return w
}

export const heir = {
  name: '新星', clubId: 'club:ENG:2:04', nationality: '中国', position: 'ST', archetype: 'finisher', origin: 'school',
} as const

export function retire(w = decorated()) {
  w.week = 38
  w.day = 1
  Object.assign(w.players[w.playerId], { age: 37, birthYear: w.season - 37 })
  endSeason(w)
  return w
}

export function parent() {
  const w = decorated()
  w.finance.balance = 2000000
  careerAction(w, { type: 'fund', id: 'pitch' })
  careerAction(w, { type: 'fund', id: 'school' })
  careerAction(w, { type: 'legend', id: 'join' })
  w.players[w.clubs[w.clubId].squadIds[0]].age = 40
  retire(w)
  careerAction(w, { type: 'legend', id: 'seal' })
  careerAction(w, { type: 'legend', id: 'stand' })
  return w
}
