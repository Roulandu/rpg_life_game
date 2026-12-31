import { defenseCredit, fixtureDayOf, matchSides, stageLabel, type GameRecord, type MatchReport, type WorldState } from '../domain'

function actionOf(m: MatchReport, role: string) {
  const good = m.keyMoments?.filter(k => k.outcome?.success) ?? []
  const stops = ['duel', 'clearance', 'headerDuel']
  const featured = m.keyMoments?.find(k => defenseCredit(k)?.won && (role === '关键扑救' ? k.kind === 'save' :
    role === '拦截解围' && stops.includes(k.kind)))
  if (featured) return description(featured)
  return attackingAction(m, good)
}

function description(action: NonNullable<MatchReport['keyMoments']>[number]) {
  const tag = action.kind === 'save' && action.titleZh !== '门前的考验' ? '门前的考验 · ' : ''
  return (action.minute + '′ ' + tag + action.titleZh + ' · ' + action.outcome!.textZh).slice(0, 180)
}

function attackingAction(m: MatchReport, good: NonNullable<MatchReport['keyMoments']>) {
  const goal = m.goals.find(g => g.isUser || g.isUserAssist)
  if (goal) return goal.minute + '′ ' + (goal.isUser ? '进球' : '助攻' + goal.scorerName)
  const action = good.find(k => ['throughBall', 'cross'].includes(k.kind)) ?? good[0]
  if (action) return description(action)
}

function firsts(m: MatchReport, games: GameRecord[], role: string) {
  const tags = []
  if (m.userStarted && !games.some(g => g.started)) tags.push('首次首发')
  if (m.userGoals && !games.some(g => g.goals)) tags.push('首次进球')
  if (m.userAssists && !games.some(g => g.assists)) tags.push('首次助攻')
  if (role && !games.some(g => g.tags.includes('首次' + role))) tags.push('首次' + role)
  return tags
}

function personalBest(games: GameRecord[], m: MatchReport) {
  const previous = games.reduce((best, g) => Math.max(best, g.rating), 0)
  return previous > 0 && (m.userRating ?? 0) > previous
}

function roleOf(w: WorldState, m: MatchReport) {
  const credit = w.office?.growth?.last
  return credit?.fixture === m.fixtureId && credit.bonus ? credit.role.split(' × ')[0] : ''
}

function tagsFor(w: WorldState, games: GameRecord[], m: MatchReport) {
  if (!m.userPlayed) return []
  const role = roleOf(w, m)
  const partial = w.office?.chronicle?.partial
  const tags = partial ? [] : firsts(m, games, role)
  if (personalBest(games, m)) tags.push(partial ? '归档后评分新高' : '单场评分新高')
  if (role && !tags.includes('首次' + role) && (m.userRating ?? 0) >= 8) tags.push('高光 · ' + role)
  return tags
}

export function archiveGame(w: WorldState, m: MatchReport) {
  const f = w.fixtures[m.fixtureId]
  if (!w.office || !f || f.report !== m || m.status !== 'final') return
  const { games } = w.office.chronicle ??= { games: [] }
  if (games.some(g => g.season === m.season && g.fixture === m.fixtureId)) return
  const side = matchSides(m, w.clubId)
  const entry: GameRecord = {
    fixture: f.id, season: m.season, week: m.week, day: fixtureDayOf(f), stage: stageLabel(f),
    club: side.ownId, own: side.own, opponent: side.opponent, scored: side.scored, conceded: side.conceded,
    started: m.userStarted, minutes: m.userMinutes, goals: m.userGoals, assists: m.userAssists,
    rating: m.userRating ?? 0, tags: tagsFor(w, games, m),
  }
  if (m.motmName) entry.person = m.motmName
  const action = m.userPlayed && actionOf(m, roleOf(w, m))
  if (action) entry.action = action
  games.push(entry)
}
