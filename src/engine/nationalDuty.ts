import { clamp, internationalWeeks, nations, overall, positionGroup } from '../domain'
import type { Player, WorldState } from '../domain'
import { createRng } from '../lib'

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
  const minutes = score >= 3 ? rng.int(65, 90) : rng.int(16, 40)
  const diff = (rating - rival.reputation) / 35
  const scored = rng.poisson(Math.max(0.4, 1.35 + diff))
  const conceded = rng.poisson(Math.max(0.4, 1.25 - diff))
  const share = { GK: 0, DEF: 0.035, MID: 0.11, FWD: 0.24 }[positionGroup(p.position)]
  let goals = 0
  let assists = 0
  for (let i = 0; i < scored; i++) {
    if (rng.int(1, 90) > minutes) continue
    if (rng.chance(share)) goals++
    else if (rng.chance(share > 0 ? 0.11 : 0.005)) assists++
  }
  const opponent = rival.nameZh
  const { season, week } = w
  w.international!.matches.unshift({ season, week, tier, opponent, minutes, scored, conceded, goals, assists })
  p.fitness = clamp(p.fitness - Math.ceil(minutes / 6) - 3, 0, 100)
  p.reputation.national = clamp(p.reputation.national + 1 + goals, 0, 100)
  w.news.unshift({
    id: 'national:' + key, season, week, day: w.day, kind: 'match',
    title: p.nationality + tier + '征召 · ' + scored + '–' + conceded + ' ' + opponent,
    body: '国际比赛出场 ' + minutes + ' 分钟，' + goals + ' 球 ' + assists + ' 助攻。已计入国家队档案。',
  })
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
