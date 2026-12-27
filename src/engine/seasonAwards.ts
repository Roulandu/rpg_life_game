import { cupWinner } from './domesticCup'
import { displayName, nationOf } from '../domain'
import type { CareerEntry, Club, Id, League, Player, SeasonStat, SeasonSummary, WorldState } from '../domain'

export function leagueTopScorer(world: WorldState, leagueId: Id): Player | null {
  return rankedScorers(world, leagueId)[0] ?? null
}

export function rankedScorers(world: WorldState, leagueId: Id): Player[] {
  const league = world.leagues[leagueId]
  if (!league) return []
  const clubIds = new Set(league.clubIds)
  const candidates = Object.values(world.players).filter(
    (player) => clubIds.has(player.clubId) && player.seasonStats.goals > 0,
  )
  return candidates.sort(
    (a, b) =>
      b.seasonStats.goals - a.seasonStats.goals ||
      b.seasonStats.assists - a.seasonStats.assists ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )
}

/** 同联赛同年龄段里数据最好的那一位：年轻球员奖也要有对手，不能只看主角自己的数字。 */
export function bestUnder21(world: WorldState, leagueId: Id): Player | null {
  const clubIds = new Set(world.leagues[leagueId]?.clubIds ?? [])
  const candidates = Object.values(world.players).filter(
    (player) =>
      clubIds.has(player.clubId) && player.age <= 21 && player.seasonStats.appearances >= 15,
  )
  if (candidates.length === 0) return null
  candidates.sort(
    (a, b) =>
      b.seasonStats.goals + b.seasonStats.assists - (a.seasonStats.goals + a.seasonStats.assists) ||
      b.seasonStats.ratingSum - a.seasonStats.ratingSum ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )
  return candidates[0]!
}

function isBestYoungPlayer(
  world: WorldState,
  league: League | undefined,
  user: Player,
  averageRating: number,
): boolean {
  if (user.age > 21) return false
  if (user.seasonStats.appearances < 15) return false
  if (averageRating < 7) return false
  const best = league ? bestUnder21(world, league.id) : null
  return !best || best.id === user.id
}

function wonContinental(world: WorldState) {
  const cup = world.international?.cup
  return cup?.season === world.season && cup.champion === world.clubId
}

function worldChampion(w: WorldState) {
  const cup = w.office?.worldCups?.[0]
  const winner = cup?.games[36]?.winner
  return cup?.season === w.season && winner && nationOf(winner) === w.players[w.playerId].nationality &&
    cup.games.some(g => g.played)
}

export function collectAwards(
  world: WorldState,
  user: Player,
  league: League | undefined,
  position: number,
  averageRating: number,
): string[] {
  const awards: string[] = []
  if (worldChampion(world)) awards.push('世界大赛冠军')
  if (wonContinental(world)) awards.push('洲际杯冠军')
  if (cupWinner(world) === world.clubId) awards.push('国内杯冠军')
  if (position === 1) awards.push(`${league?.nameZh ?? '联赛'}冠军`)
  if (league && leagueTopScorer(world, league.id)?.isUser) awards.push('联赛金靴')
  if (isBestYoungPlayer(world, league, user, averageRating)) awards.push('赛季最佳年轻球员')
  return awards
}

interface SeasonSummaryInput {
  endedSeason: number
  club: Club
  position: number
  stats: SeasonStat
  averageRating: number
  awards: string[]
  note: string | undefined
}

export function buildSeasonSummary(input: SeasonSummaryInput): SeasonSummary {
  return {
    season: input.endedSeason,
    clubId: input.club.id,
    clubName: input.club.nameZh,
    tier: input.club.tier,
    leaguePosition: input.position,
    appearances: input.stats.appearances,
    goals: input.stats.goals,
    assists: input.stats.assists,
    averageRating: input.averageRating,
    awards: input.awards,
    note: input.note,
  }
}

interface SeasonHistoryInput {
  endedSeason: number
  user: Player
  club: Club
  stats: SeasonStat
  averageRating: number
  note: string | undefined
}

export function recordSeasonHistory(input: SeasonHistoryInput): void {
  const entry: CareerEntry = {
    season: input.endedSeason,
    age: input.user.age - 1,
    clubId: input.club.id,
    clubName: input.club.nameZh,
    tier: input.club.tier,
    appearances: input.stats.appearances,
    goals: input.stats.goals,
    assists: input.stats.assists,
    averageRating: input.averageRating,
    note: input.note,
  }
  input.user.careerStats.push({ ...input.stats })
  input.user.history.push(entry)
}

interface SeasonNewsInput {
  world: WorldState
  user: Player
  endedSeason: number
  nextSeason: number
  club: Club
  position: number
  stats: SeasonStat
  averageRating: number
  awards: string[]
  promoted: boolean
  relegated: boolean
  retired: boolean
  reason: string | null
}

export function publishSeasonNews(input: SeasonNewsInput): void {
  const { world, club, endedSeason, nextSeason, stats, averageRating, awards } = input
  const awardText = awards.length > 0 ? ` 个人荣誉：${awards.join('、')}。` : ''
  world.news.unshift({
    id: `news:season:end:${endedSeason}`,
    season: endedSeason,
    week: world.totalWeeks,
    title: `${endedSeason}/${String(endedSeason + 1).slice(-2)} 赛季结束`,
    body: `${club.nameZh} 最终排名第 ${input.position || '—'} 位。你出场 ${stats.appearances} 次，打进 ${stats.goals} 球，平均评分 ${averageRating.toFixed(1)}。${awardText}`,
    kind: 'award',
  })
  if (input.promoted || input.relegated) {
    world.news.unshift({
      id: `news:season:movement:${endedSeason}`,
      season: endedSeason,
      week: world.totalWeeks,
      title: input.promoted ? '升级成功' : '不幸降级',
      body: input.promoted
        ? `${club.nameZh} 获得了升级资格，下赛季将征战更高一级联赛。`
        : `${club.nameZh} 排名靠后，下赛季将降入低一级联赛。`,
      kind: 'club',
    })
  }
  if (input.retired) {
    world.news.unshift({
      id: `news:retire:${endedSeason}`,
      season: endedSeason,
      week: world.totalWeeks,
      title: '挂靴时刻',
      body: `${displayName(input.user)} 宣布结束球员生涯。${input.reason}让他做出了这个决定。`,
      kind: 'award',
    })
  } else {
    const current = world.clubs[world.clubId]
    world.news.unshift({
      id: `news:season:start:${nextSeason}`,
      season: nextSeason,
      week: 1,
      title: `${nextSeason}/${String(nextSeason + 1).slice(-2)} 赛季开始`,
      body: `新赛季的赛程已经公布。${current.nameZh} 将在 ${nextSeason} 赛季继续征战${world.leagues[current.leagueId]?.nameZh ?? '联赛'}。`,
      kind: 'system',
    })
  }
  world.news = world.news.slice(0, 120)
}
