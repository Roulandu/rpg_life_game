import { internationalWeeks, nationalRules, nationalTierFor, nations, overall } from '../domain'
import type { WorldState } from '../domain'
import { createRng } from '../lib'
import { nationalSquad } from './nationalPool'
import { scheduleInternational } from './internationalMatch'

export function selectionScore(w: WorldState, reputation: number) {
  const player = w.players[w.playerId]
  const rule = nationalRules[nationalTierFor(player.age)]
  const stats = player.seasonStats
  const recent = stats.ratingCount ? (stats.ratingSum / stats.ratingCount - 6.5) * 2 : 0
  const readiness = (player.form - 50) * 0.08 + (player.fitness - 80) * 0.06
  const visibility = player.reputation.national * 0.04 + (w.clubs[w.clubId].tier === 1 ? 1.5 : 0)
  const fit = Math.min(2, player.age - rule.min) * 0.4
  const variation = createRng(w.seed, 'selection-window', w.season, w.week, player.id).float(-1, 1)
  return overall(player) + recent + readiness + visibility + fit + variation - rule.threshold + (80 - reputation) * 0.35
}

function playInternational(w: WorldState, key: string, rating: number, score: number): void {
  const p = w.players[w.playerId]
  const rng = createRng(w.seed, 'international', key, p.nationality)
  const tier = nationalTierFor(p.age)
  const rival = rng.pick(nations.filter(n => n.nameZh !== p.nationality))
  const own = { id: w.clubId, name: p.nationality, strength: rating }
  const squad = [...nationalSquad(w, own, tier), p.id]
  const opponent = { id: 'nation:' + rival.code, name: rival.nameZh, strength: rival.reputation }
  const minutes = score >= 3 ? 90 : rng.int(16, 40)
  w.news.unshift({
    id: 'callup:' + key, season: w.season, week: w.week, day: w.day, kind: 'match',
    title: p.nationality + ' ' + tier + ' 征召',
    body: nationalRules[tier].event + ' · 对阵' + rival.nameZh + '，你将' + (minutes === 90 ? '首发出场。' : '替补待命。'),
  })
  scheduleInternational(w, { fixtureId: 'national:' + key, opponent, tier, squad, slot: 0, minutes }, true, 1)
}

/** 俱乐部当日有比赛时由日程入口让路。每次国际窗口至多选拔一次。 */
export function nationalDuty(w: WorldState): boolean {
  const record = w.international
  if (!record || record.start > w.season || w.day !== 3 || !internationalWeeks.includes(w.week)) return false
  const key = w.season + ':' + w.week
  if (record.lastWindow === key) return false
  record.lastWindow = key
  const p = w.players[w.playerId]
  const rule = nationalRules[nationalTierFor(p.age)]
  if (p.injury || p.age < rule.min || p.fitness < rule.fitness) return false
  const rating = nations.find(n => n.nameZh === p.nationality)?.reputation ?? 75
  const score = selectionScore(w, rating)
  if (score < 0) return false
  playInternational(w, key, rating, score)
  return true
}