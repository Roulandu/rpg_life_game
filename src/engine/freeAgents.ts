import { replaceShirt } from './shirts'
import { syncPartners } from './partnership'
import { overall, round1 } from '../domain'
import type { Club, Player, WorldState } from '../domain'
import { affordable } from './recruitment'
import { createRng } from '../lib'

/** 同位置的到期球员同时进入市场，按目的队实力匹配。无人接手的球员由原队续约。 */
function candidates(w: WorldState) {
  const groups = new Map<string, Player[]>()
  for (const player of Object.values(w.players)) {
    if (player.isUser || player.contract.endSeason > w.season) continue
    const rng = createRng(w.seed, 'free-agent', w.season, player.id)
    const reserve = player.seasonStats.starts < 10
    if (!rng.chance(reserve ? 0.48 : 0.2)) continue
    const pool = groups.get(player.position) ?? []
    pool.push(player)
    groups.set(player.position, pool)
  }
  return groups
}

function wage(w: WorldState, p: Player, next: Club) {
  const factor = 1.04 + (next.reputation - w.clubs[p.clubId].reputation) / 200
  return Math.max(100, Math.round(p.contract.wageWeekly * factor / 100) * 100)
}

function switchClub(w: WorldState, player: Player, next: Club, paid: boolean) {
  const old = w.clubs[player.clubId]
  const stats = player.seasonStats
  const note = paid ? '永久转会至' + next.nameZh : '合同到期免签离队'
  player.history.push({
    season: w.season, age: paid ? player.age : player.age - 1, clubId: old.id, clubName: old.nameZh, tier: old.tier,
    appearances: stats.appearances, goals: stats.goals, assists: stats.assists,
    averageRating: round1(stats.ratingSum / Math.max(1, stats.ratingCount)), note,
  })
  const wageWeekly = wage(w, player, next)
  const startSeason = paid ? w.season : w.season + 1
  player.clubId = stats.clubId = next.id
  player.contract = { clubId: next.id, wageWeekly, startSeason, endSeason: w.season + 2 }
  const rival = w.office?.rival
  if (rival?.id === player.id) {
    rival.club = next.nameZh
    const route = old.nameZh + ' → ' + next.nameZh
    rival.transfers.unshift(startSeason + ' · ' + (paid ? '转会' : '免签') + ' · ' + route)
    rival.transfers = rival.transfers.slice(0, 80)
  }
  const contact = w.relationships['rel:teammate:' + player.id]
  if (contact) contact.summary = player.nameZh + ' 已加盟' + next.nameZh + '，曾与你并肩作战。'
  if (paid) return
  const label = '免签 · ' + player.nameZh + ' · ' + old.nameZh + ' → ' + next.nameZh
  if (old.id === w.clubId || next.id === w.clubId) w.office!.market!.unshift(label)
  else w.office!.market!.push(label)
}

/** 同位置互补。双边均能注册才落笔，免签不划拨转会费。 */
export function exchange(w: WorldState, outgoing: Player, target: Player, fee: number) {
  const buyer = w.clubs[outgoing.clubId]
  const seller = w.clubs[target.clubId]
  if (buyer === seller || outgoing.position !== target.position) return false
  const a = buyer.squadIds.indexOf(outgoing.id)
  const b = seller.squadIds.indexOf(target.id)
  if (a < 0 || b < 0) return false
  if (!affordable(w, buyer, { wage: wage(w, target, buyer), bonus: 0, fee })) return false
  if (!affordable(w, seller, { wage: wage(w, outgoing, seller), bonus: 0, fee: 0 })) return false
  buyer.budget -= fee
  seller.budget += fee
  buyer.squadIds[a] = target.id
  seller.squadIds[b] = outgoing.id
  if (buyer.id === w.clubId) replaceShirt(w, outgoing.id, target.id)
  if (seller.id === w.clubId) replaceShirt(w, target.id, outgoing.id)
  switchClub(w, outgoing, seller, fee > 0)
  switchClub(w, target, buyer, fee > 0)
  syncPartners(w)
  return true
}

function placePlayers(w: WorldState, pool: Player[]) {
  const slots = [...pool].sort((a, b) => w.clubs[b.clubId].reputation - w.clubs[a.clubId].reputation)
  pool.sort((a, b) => overall(b) - overall(a))
  const signed = new Set<Player>()
  for (const outgoing of slots) {
    if (signed.has(outgoing)) continue
    for (const target of pool) {
      if (target === outgoing) break
      if (signed.has(target) || !exchange(w, outgoing, target, 0)) continue
      signed.add(target)
      break
    }
    signed.add(outgoing)
  }
}

/** 合同期满时，宿敌优先争取更高声望的球队。仍要求同位置、双方到期及工资预算充足。 */
function rivalMarket(w: WorldState) {
  const r = w.office?.rival
  if (!r || r.retired) return
  const p = w.players[r.id]
  if (!p || p.contract.endSeason > w.season) return
  const clubs = w.clubs
  const targets = Object.values(w.players).filter(other =>
    !other.isUser && other.position === p.position && other.contract.endSeason <= w.season &&
    clubs[other.clubId].reputation > clubs[p.clubId].reputation)
  targets.sort((a, b) => clubs[b.clubId].reputation - clubs[a.clubId].reputation)
  targets.some(other => exchange(w, p, other, 0))
}

export function clearFreeMarket(w: WorldState): void {
  if (!w.office) return
  w.office.market = []
  rivalMarket(w)
  for (const pool of candidates(w).values()) {
    if (pool.length > 1) placePlayers(w, pool)
  }
  w.office.market = w.office.market.slice(0, 40)
}