import { computeClubStrength, overall, windowEnd } from '../domain'
import type { Player, WorldState } from '../domain'
import { createRng } from '../lib'
import { exchange } from './freeAgents'

function candidates(w: WorldState) {
  const excluded = new Set([w.clubId, w.office?.loan?.parent, w.office?.precontract?.clubId])
  const active = Object.values(w.players).filter(p =>
    !p.isUser && !excluded.has(p.clubId) && !p.injury && p.contract.endSeason > w.season &&
    p.history.at(-1)?.season !== w.season)
  return createRng(w.seed, 'paid-market', w.season, w.week).shuffle(active)
    .map(p => ({ p, rating: overall(p) }))
}

function deal(w: WorldState, outgoing: Player, target: Player, used: Set<string>) {
  const buyer = w.clubs[outgoing.clubId]
  const seller = w.clubs[target.clubId]
  const fee = Math.round((target.value - outgoing.value) / 100) * 100
  if (fee <= 0 || !exchange(w, outgoing, target, fee)) return null
  for (const club of [buyer, seller]) {
    club.strength = computeClubStrength(club, w.players)
    used.add(club.id)
  }
  return buyer.nameZh + '送出' + outgoing.nameZh + '，向' + seller.nameZh +
    '补差 £' + fee / 100 + '，签下' + target.nameZh
}

/** 每个窗口至多三组同位置交易，买方获得即战力，卖方得到补偿和替代球员。 */
export function paidMarket(w: WorldState) {
  if (!w.office || w.week !== windowEnd(w.week)) return
  const market = w.office.market ??= []
  const prefix = '永久转会 · ' + w.season + ' 第' + w.week + '周 · '
  if (market.some(item => item.startsWith(prefix))) return
  matchPairs(w, market, prefix)
  w.office.market = market.slice(0, 40)
}

function matchPairs(w: WorldState, market: string[], prefix: string) {
  const pool = candidates(w)
  const used = new Set<string>()
  for (const outgoing of pool) {
    if (used.has(outgoing.p.clubId)) continue
    for (const target of pool) {
      if (target.rating < outgoing.rating + 2 || target.p.position !== outgoing.p.position) continue
      if (used.has(target.p.clubId)) continue
      const label = deal(w, outgoing.p, target.p, used)
      if (!label) continue
      market.unshift(prefix + label)
      break
    }
    if (used.size >= 6) break
  }
}