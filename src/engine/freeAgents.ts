import { overall, round1 } from '../domain'
import type { Club, Player, WorldState } from '../domain'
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

function switchClub(w: WorldState, player: Player, next: Club) {
  const old = w.clubs[player.clubId]
  const stats = player.seasonStats
  player.history.push({
    season: w.season, age: player.age - 1, clubId: old.id, clubName: old.nameZh, tier: old.tier,
    appearances: stats.appearances, goals: stats.goals, assists: stats.assists,
    averageRating: round1(stats.ratingSum / Math.max(1, stats.ratingCount)), note: '合同到期免签离队',
  })
  player.clubId = next.id
  const factor = 1.04 + (next.reputation - old.reputation) / 200
  const wageWeekly = Math.max(100, Math.round(player.contract.wageWeekly * factor / 100) * 100)
  player.contract = { clubId: next.id, wageWeekly, startSeason: w.season + 1, endSeason: w.season + 2 }
  const contact = w.relationships['rel:teammate:' + player.id]
  if (contact) contact.summary = player.nameZh + ' 已免签加盟' + next.nameZh + '，曾与你并肩作战。'
  const label = player.nameZh + ' · ' + old.nameZh + ' → ' + next.nameZh
  if (old.id === w.clubId || next.id === w.clubId) w.office!.market!.unshift(label)
  else w.office!.market!.push(label)
}

function placePlayers(w: WorldState, pool: Player[]) {
  const slots = pool.map(p => {
    const club = w.clubs[p.clubId]
    return { club, index: club.squadIds.indexOf(p.id) }
  }).sort((a, b) => b.club.reputation - a.club.reputation)
  pool.sort((a, b) => overall(b) - overall(a))
  slots.forEach(({ club, index }, i) => {
    const player = pool[i]
    if (player.clubId !== club.id) switchClub(w, player, club)
    club.squadIds[index] = player.id
  })
}

export function clearFreeMarket(w: WorldState): void {
  if (!w.office) return
  w.office.market = []
  for (const pool of candidates(w).values()) {
    if (pool.length > 1) placePlayers(w, pool)
  }
  w.office.market = w.office.market.slice(0, 40)
}
