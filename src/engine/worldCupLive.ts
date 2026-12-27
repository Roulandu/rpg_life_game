import { nations, nationalRules, nationalTierFor, worldStage } from '../domain'
import type { WorldGame, WorldState } from '../domain'
import { createRng } from '../lib'
import { scheduleInternational } from './internationalMatch'
import { selectionScore } from './nationalDuty'
import { nationalSquad } from './nationalPool'

export function callForWorldCup(w: WorldState, g: WorldGame) {
  const p = w.players[w.playerId]
  const tier = nationalTierFor(p.age)
  if (tier !== '成年队' || p.injury || p.fitness < nationalRules[tier].fitness) return false
  const team = nations.find(n => n.nameZh === p.nationality)
  if (!team || ![g.home, g.away].includes(team.code)) return false
  const score = selectionScore(w, team.reputation)
  if (score < 0) return false
  const rival = nations.find(n => n.code === (g.home === team.code ? g.away : g.home))!
  const own = { id: w.clubId, name: team.nameZh, strength: team.reputation }
  const squad = [...nationalSquad(w, own, tier), p.id]
  const opponent = { id: 'nation:' + rival.code, name: rival.nameZh, strength: rival.reputation }
  const minutes = score >= 3 ? 90 : createRng(w.seed, 'world-minutes', g.id).int(16, 40)
  scheduleInternational(w, { fixtureId: g.id, opponent, tier, squad, slot: 0, minutes }, true, 1)
  w.fixtures[g.id].neutral = true
  w.news.unshift({ id: 'callup:' + g.id, season: w.season, week: w.week, day: w.day, kind: 'match',
    title: '世界大赛 · ' + worldStage(g.week), body: team.nameZh + '征召你对阵' + rival.nameZh + '。' })
  return true
}
