import { internationalWeeks, nations, overall } from '../domain'
import type { Player, WorldState } from '../domain'
import { createRng } from '../lib'

import { guestSquad } from './guestSquad'
import { scheduleInternational } from './internationalMatch'

function tierFor(age: number) {
  if (age <= 17) return 'U17'
  if (age <= 19) return 'U19'
  return age <= 21 ? 'U21' : '成年队'
}

function selection(player: Player, reputation: number): number {
  const tier = tierFor(player.age)
  const threshold = { U17: 57, U19: 62, U21: 67, 成年队: 75 }[tier]
  const performance = player.seasonStats
  const rating = performance.ratingSum / Math.max(1, performance.ratingCount)
  const recent = performance.ratingCount ? (rating - 6.5) * 2 : 0
  const readiness = (player.form - 50) * 0.08 + (player.fitness - 80) * 0.06
  return overall(player) + recent + readiness - threshold + (80 - reputation) * 0.35
}

function playInternational(w: WorldState, key: string, rating: number, score: number): void {
  const p = w.players[w.playerId]
  const rng = createRng(w.seed, 'international', key, p.nationality)
  const tier = tierFor(p.age)
  const rival = rng.pick(nations.filter(n => n.nameZh !== p.nationality))
  const own = { id: w.clubId, name: p.nationality, strength: rating }
  const squad = [...guestSquad(w, own, tier), p.id]
  const opponent = { id: 'nation:' + rival.code, name: rival.nameZh, strength: rival.reputation }
  const minutes = score >= 3 ? 90 : rng.int(16, 40)
  scheduleInternational(w, { fixtureId: 'national:' + key, opponent, tier, squad, slot: 0, minutes }, true, 1)
}

/** 当天已有俱乐部赛事时让路。征召按赛季和窗口去重，国家队不改俱乐部的统计。 */
export function nationalDuty(w: WorldState): boolean {
  const record = w.international
  if (!record || record.start > w.season || w.day !== 3 || !internationalWeeks.includes(w.week)) return false
  const key = w.season + ':' + w.week
  if (record.lastWindow === key) return false
  record.lastWindow = key
  const p = w.players[w.playerId]
  if (p.injury || p.fitness < 45) return false
  const rating = nations.find(n => n.nameZh === p.nationality)?.reputation ?? 75
  const score = selection(p, rating)
  if (score < 0) return false
  playInternational(w, key, rating, score)
  return true
}
