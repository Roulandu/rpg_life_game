import { matchImpact, userEntryMinuteOf, type MatchReport, type WorldState } from '../../../domain'
import type { Chapter } from './chapter'

export function liveRole(m: MatchReport) {
  if (!m.userPlayed || m.currentMinute < userEntryMinuteOf(m)) return '场边'
  return m.userStarted ? '首发' : '替补'
}

export function onMatchday(world: WorldState, m: MatchReport): Chapter {
  const { appearances, starts } = world.players[world.playerId].seasonStats
  const role = liveRole(m)
  const goal = role === '场边' ? '在场边观察局势' : role === '首发' && !starts
    ? '本季第一次首发' : !appearances ? '本季首次登场' : '比赛正在进行'
  const score = `${m.homeName} ${m.homeGoals} – ${m.awayGoals} ${m.awayName}`
  const record = role === '场边' ? '' : `。你已经贡献 ${m.userGoals} 球、${m.userAssists} 次助攻`
  return { title: '比赛日', goal, scene: score + (m.userGoals || m.userAssists ? record : ''), to: '/match', action: '回到球场' }
}

export function priorSeason(world: WorldState): Chapter | undefined {
  const last = world.seasonSummaries.find(s => s.season === world.season - 1)
  if (!last || world.week > 2 || world.players[world.playerId].seasonStats.appearances) return
  const same = last.clubId === world.clubId
  const league = world.leagues[world.clubs[world.clubId].leagueId]
  const promoted = same && (league.tier < last.tier || last.note === '随队升级')
  const medal = last.awards.find(a => a.includes('金球')) ?? last.awards.at(-1)
  const achievement = medal ? `，收获${medal}` : ''
  const goal = promoted ? `升级后的第一考 · ${league.nameZh}` : same ? '把上季的表现带到新赛季' : '在新东家重新赢得位置'
  return { title: '新赛季', goal, scene: `上季效力${last.clubName}，${last.appearances} 次出场，${last.goals} 球、${last.assists} 次助攻${achievement}。准备本季首秀。`,
    to: '/schedule', action: '查看开局对手' }
}

function contribution(match: MatchReport) {
  const impact = matchImpact(match)
  if (impact) return `${impact.minute}′ ${impact.kind === 'assist' ? '助攻' : '进球'} · ${impact.label}（${impact.score}）。`
  if (match.userGoals || match.userAssists) return `${match.userGoals} 球、${match.userAssists} 次助攻。`
  return ''
}

export function recentMoment(world: WorldState) {
  const m = world.lastMatch
  if (!m || m.status !== 'final' || m.season !== world.season || world.week - m.week > 1) return ''
  if (![m.homeId, m.awayId].includes(world.clubId)) return ''
  if (!m.userPlayed) return '上场比赛你未出场。看看同位置竞争，再决定本周练什么。'
  return describeAppearance(world, m)
}

function describeAppearance(world: WorldState, m: MatchReport) {
  const stats = world.players[world.playerId].seasonStats
  const first = stats.appearances === 1 && !world.players[world.playerId].history.some(h => h.appearances)
  const role = m.userStarted ? '首发' : '替补'
  const start = first ? '生涯首秀' : m.userStarted && stats.starts === 1 ? '本季首次首发' : '上场'
  const lost = (m.homeGoals - m.awayGoals) * (world.clubId === m.homeId ? 1 : -1) < 0
  const loss = lost ? '球队失利。' : ''
  const impact = contribution(m)
  if (!impact && !lost && routineStart(m, stats.starts, first)) return ''
  return `${start} · ${role} ${m.userMinutes} 分钟。${impact}${loss}`
}

function routineStart(match: MatchReport, starts: number, first: boolean) {
  return !first && match.userStarted && starts > 1
}

export function nextStart(world: WorldState): Pick<Chapter, 'goal' | 'scene'> {
  const p = world.players[world.playerId]
  const { starts, appearances } = p.seasonStats
  const target = starts === 1 ? 2 : (Math.floor(starts / 3) + 1) * 3
  const goal = target === 2 ? '争取第二次首发' : `冲击本季第 ${target} 次首发`
  const focus = p.fitness < 55 ? '先恢复体能，别带着疲劳竞争。' : '看看教练的最新评估，再决定加练什么。'
  return { goal, scene: `本季 ${appearances} 次出场，${starts} 次首发。${focus}` }
}
