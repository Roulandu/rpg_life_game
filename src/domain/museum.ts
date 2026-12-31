import { validArchive, gameLine, type GameRecord } from './chronicle'
import type { MatchBall } from './matchBalls'
import { gameCaption } from './souvenirs'
import { z } from 'zod'
import type { WorldState } from './types'

const count = z.number().int().min(0).max(10000)
const season = z.number().int().positive()
const text = z.string().min(1).max(160)
const record = z.object({
  season, clubId: text, clubName: text, appearances: count, goals: count, assists: count,
  tier: count.positive().optional(), averageRating: z.number().optional(),
  awards: z.array(text).max(100), leaguePosition: count, note: z.string().optional(),
})
type Summary = z.infer<typeof record>
export type Exhibit = { id: string; kind: 'cup' | 'medal' | 'milestone' | 'shirt' | 'ball'; ball?: MatchBall; title: string; season: number; detail: string }

export const museumSchema = z.object({
  featured: z.string().min(1).max(380).optional(), season: season.optional(),
}).strict().refine(m => Boolean(m.featured) === Boolean(m.season))

export function seasons(w: WorldState) {
  const byYear = new Map<number, Summary>()
  for (const s of w.seasonSummaries) {
    const item = record.safeParse(s)
    if (!item.success || item.data.season > w.season || byYear.has(item.data.season)) continue
    byYear.set(item.data.season, item.data)
  }
  return [...byYear.values()].sort((a, b) => a.season - b.season)
}

export function leagueYears(w: WorldState) {
  const years = seasons(w)
  const current = w.players[w.playerId]?.seasonStats
  if (current && current.season === w.season && years.at(-1)?.season !== w.season) {
    years.push({ ...current, clubName: w.clubs[w.clubId]?.nameZh ?? '', awards: [], leaguePosition: 0 })
  }
  return years
}

function awardSource(title: string, s: Summary, games: GameRecord[]) {
  const competition = ['世界大赛', '洲际杯', '国内杯'].find(c => title === c + '冠军')
  const season = games.filter(g => g.season === s.season)
  const final = competition && season.find(g => g.stage === competition + ' · 决赛' &&
    (competition === '世界大赛' || g.club === s.clubId))
  if (final) return ' · 决赛记录：' + gameLine(final)
  if (competition) return ' · 来源为赛季结算'
  const last = season.filter(g => g.club === s.clubId && g.stage.startsWith('联赛')).at(-1)
  return last ? ' · 赛季结算，末次联赛记录：' + gameLine(last) : ' · 来源为赛季结算'
}

function prizes(s: Summary, games: GameRecord[]): Exhibit[] {
  const entries = new Set(s.awards)
  if (s.leaguePosition === 2 && s.appearances > 0) entries.add('联赛亚军银牌')
  return [...entries].map(title => ({
    id: ['award', s.season, s.clubId, title].join(':'), season: s.season, title,
    kind: title.endsWith('冠军') ? 'cup' : 'medal',
    detail: s.clubName + ' · 联赛第 ' + s.leaguePosition + ' 名 · ' + s.appearances + ' 场 ' + s.goals + ' 球' + awardSource(title, s, games),
  }))
}

const marks = [
  ['appearances', '出场', '次', '首秀'], ['goals', '进球', '个', '首球'], ['assists', '助攻', '次', '首次助攻'],
] as const

function milestones(years: Summary[]): Exhibit[] {
  const rows: Exhibit[] = []
  for (const [stat, label, unit, first] of marks) {
    let total = 0
    for (const s of years) {
      for (const n of [1, 10, 50, 100, 200, 300, 500, 750, 1000]) {
        if (total >= n || total + s[stat] < n) continue
        rows.push({ id: stat + ':' + n, kind: 'milestone', season: s.season,
          title: '联赛' + (n === 1 ? first : label + ' ' + n + ' ' + unit),
          detail: '按历季联赛统计，生涯' + label + '在本赛季达到 ' + n + ' ' + unit + '。' })
      }
      total += s[stat]
    }
  }
  return rows
}

export function museumItems(w: WorldState) {
  const years = leagueYears(w)
  const games = w.office?.chronicle?.games ?? []
  const rows = [...years.flatMap(s => prizes(s, games)), ...milestones(years)]
  for (const g of games) {
    for (const title of g.tags) rows.push({ id: 'game:' + g.fixture + ':' + title, kind: 'milestone',
      title, season: g.season, detail: gameLine(g) })
  }
  addSouvenirs(w, rows)
  return rows.sort((a, b) => b.season - a.season)
}

export function validMuseum(w: WorldState) {
  const m = w.office?.museum
  if (!m) return false
  const archive = w.office?.chronicle
  if (archive && !validArchive(w, archive.games)) return false
  if (!m.featured) return true
  if (!m.season || m.season > w.season) return false
  return museumItems(w).some(item => item.id === m.featured && item.season <= m.season!)
}

function addSouvenirs(w: WorldState, rows: Exhibit[]) {
  for (const ball of w.office?.matchBalls ?? []) {
    const { game, goals } = ball
    rows.push({ id: 'ball:' + game.id, kind: 'ball', ball, season: game.season,
      title: '帽子戏法 · 单场 ' + goals.length + ' 球', detail: gameCaption(game) })
  }
  for (const { game, player } of w.office?.souvenirs?.shirts ?? []) {
    rows.push({ id: 'shirt:' + game.id, kind: 'shirt', title: player.name + ' · ' + player.number + ' 号',
      season: game.season, detail: gameCaption(game) + ' · 我穿 ' + game.ownNumber + ' 号，该球员进球 ' + player.goals + ' 个。' })
  }
  const matches = w.international?.matches ?? []
  for (const tier of new Set(matches.map(m => m.tier))) {
    const m = matches.filter(entry => entry.tier === tier).at(-1)!
    rows.push({ id: 'national:' + tier, kind: 'milestone', title: tier + ' 首次出场记录', season: m.season,
      detail: '第 ' + m.week + ' 周对阵' + m.opponent + '，出场 ' + m.minutes + ' 分钟。' })
  }
}
