import { z } from 'zod'
import { competitionStage } from './competition'
import { computeLeagueTable } from './leagueTable'
import { worldStage } from './worldCup'
import type { Fixture, WorldState } from './types'

const text = z.string().min(1).max(180)
const score = z.number().int().min(0).max(120)
export const gameRecord = z.object({
  fixture: text, season: z.number().int().positive(), week: score.min(1).max(52), day: score.min(1).max(7),
  own: text, club: text, opponent: text, stage: text, person: text.optional(), action: text.optional(),
  scored: score, conceded: score, minutes: score.max(90), started: z.boolean(),
  rating: z.number().min(0).max(10), goals: score, assists: score, tags: z.array(text).max(8),
}).strict().refine(g => g.minutes > 0 || !(g.started || g.tags.length || g.goals || g.assists || g.rating))
export type GameRecord = z.infer<typeof gameRecord>

export function stageLabel(f: Fixture) {
  if (f.id.startsWith('national:world:')) return '世界大赛 · ' + worldStage(f.week)
  const id = f.competitionId
  const label = id === 'national' ? '国家队' : id === 'continental' ? '洲际杯' : id.startsWith('cup:') ? '国内杯' : '联赛'
  return label + ' · ' + competitionStage(id, f.round)
}

export function matchStakes(w: WorldState, f: Fixture) {
  const label = stageLabel(f)
  if (label.endsWith('· 决赛')) return label + ' · 一场定冠军'
  if (!f.competitionId.startsWith('league:') || f.week < w.totalWeeks - 7) return label
  const table = computeLeagueTable(w, f.competitionId)
  const rank = table.findIndex(r => r.clubId === w.clubId)
  const league = w.leagues[f.competitionId]
  if (rank < 0 || !league) return label
  const gap = table[0].points - table[rank].points
  if (rank < 3 && gap <= 6) return label + ' · 争冠，距榜首 ' + gap + ' 分'
  if (league.promotionSlots && rank < league.promotionSlots + 2) return label + ' · 升级冲刺'
  if (league.relegationSlots && rank >= table.length - league.relegationSlots - 2) return label + ' · 保级战'
  return label
}

export function clubIdentity(w: WorldState) {
  const games = (w.office?.chronicle?.games ?? []).filter(g => g.club === w.clubId && g.minutes)
  return identity(w, games)
}

function identity(w: WorldState, games: GameRecord[]) {
  const stars = games.filter(g => g.rating >= 7.5).length
  if (legend(w, games.length, stars)) return '俱乐部传奇'
  if (games.length >= 30 && stars >= 8) return '球队核心'
  if (games.filter(g => g.started).length >= 10) return '常规主力'
  if (w.office?.chronicle?.partial) return '履历续记'
  return games.length ? '一线队新人' : '无名新人'
}

function legend(w: WorldState, count: number, stars: number) {
  const enshrined = w.office?.wall?.some(e => e.player === w.playerId && e.club === w.clubId)
  return enshrined || (count >= 100 && stars >= 25)
}

export function gameLine(g: GameRecord) {
  const scoreline = g.own + ' ' + g.scored + '–' + g.conceded + ' ' + g.opponent
  const played = g.minutes ? g.minutes + ' 分钟 · 评分 ' + g.rating.toFixed(1) : '未上场'
  const date = '第 ' + g.week + ' 周第 ' + g.day + ' 天'
  return [date, g.stage, scoreline, played, g.action, g.person && '全场最佳 ' + g.person].filter(Boolean).join(' · ')
}

function weight(g: GameRecord) {
  const final = g.stage.endsWith('· 决赛') ? 9 : 0
  const debut = g.tags.includes('首次首发') ? 10 : 0
  return final + debut + g.tags.length * 4 + g.rating + g.goals + g.assists + Number(!!g.action)
}

export function seasonTurns(w: WorldState, season: number) {
  const games = (w.office?.chronicle?.games ?? []).filter(g => g.season === season)
  const count = Math.min(3, games.length)
  return Array.from({ length: count }, (_, i) => {
    const period = games.slice(Math.floor(i * games.length / count), Math.floor((i + 1) * games.length / count))
    return period.reduce((a, b) => weight(b) > weight(a) ? b : a)
  })
}

export function validArchive(w: WorldState, games: GameRecord[]) {
  const seen = new Set<string>()
  for (const g of games) {
    const key = g.season + ':' + g.fixture
    if (seen.has(key) || g.season > w.season) return false
    seen.add(key)
    const f = w.fixtures[g.fixture]
    if (!f || f.season !== g.season) continue
    if (!matchesFixture(f, g)) return false
  }
  return true
}

function matchesFixture(f: Fixture, g: GameRecord) {
  const home = f.homeId === g.club
  if (!home && f.awayId !== g.club) return false
  if ((home ? f.homeGoals : f.awayGoals) !== g.scored || (home ? f.awayGoals : f.homeGoals) !== g.conceded) return false
  return agrees(f, g)
}

function agrees(f: Fixture, g: GameRecord) {
  const m = f.report
  if (!m) return true
  return m.userMinutes === g.minutes && m.userStarted === g.started && m.userGoals === g.goals &&
    m.userAssists === g.assists && (m.userRating ?? 0) === g.rating
}
