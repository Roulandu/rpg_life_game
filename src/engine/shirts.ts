import { displayName, shirtOffer } from '../domain'
import type { CareerAction, WorldState } from '../domain'
import { adjustRelationship } from './relationships'

export function replaceShirt(w: WorldState, oldId: string, newId: string) {
  const reg = w.office?.shirts
  if (!reg || !Object.hasOwn(reg.byId, oldId)) return
  reg.byId[newId] = reg.byId[oldId]
  delete reg.byId[oldId]
}

export function chooseShirt(w: WorldState, action: Extract<CareerAction, { type: 'shirt' }>) {
  const s = w.office?.shirts
  const { number, holder } = action
  const offer = shirtOffer(w, number)
  if (!s || !offer || offer.waiting || holder !== offer.holder) return null
  const mate = holder ? w.relationships['rel:teammate:' + holder] : undefined
  if (holder && !offer.ready) {
    s.declined = { season: w.season, week: w.week }
    adjustRelationship(mate, 0, 1)
    return displayName(w.players[holder]) + '拒绝了交换，下周再谈或选择空号。'
  }
  const old = s.byId[w.playerId]
  if (holder) {
    s.byId[holder] = old
    adjustRelationship(mate, 1, -1)
  }
  s.byId[w.playerId] = number
  s.changed = w.season
  delete s.declined
  const prefix = holder ? '与' + displayName(w.players[holder]) + '交换球衣号码，' : ''
  return prefix + '你已注册 ' + number + ' 号球衣。'
}
