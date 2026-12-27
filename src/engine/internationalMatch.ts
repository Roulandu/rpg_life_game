import { clamp, competitionWeeks, worldStage } from '../domain'
import type { CupGame, Fixture, MatchReport, WorldState } from '../domain'
import { decide } from './domesticCup'
import { continentalRewards } from './continentalRewards'
import { addOpponent } from './guestSquad'

type Live = NonNullable<NonNullable<WorldState['international']>['live']>

export function scheduleInternational(w: WorldState, live: Live, home: boolean, round: number) {
  addOpponent(w, live.opponent, live.tier)
  w.international!.live = live
  w.fixtures[live.fixtureId] = {
    ...(!live.tier && round === competitionWeeks.continental.length ? { neutral: true } : {}),
    id: live.fixtureId, competitionId: live.tier ? 'national' : 'continental',
    season: w.season, week: w.week, day: w.day, round, status: 'scheduled', report: null,
    homeId: home ? w.clubId : live.opponent.id, awayId: home ? live.opponent.id : w.clubId,
  }
}

function recordNational(w: WorldState, live: Live, report: MatchReport) {
  const player = w.players[w.playerId]
  w.international!.matches.unshift({
    season: w.season, week: w.week, tier: live.tier!, opponent: live.opponent.name,
    scored: report.homeGoals, conceded: report.awayGoals, goals: report.userGoals,
    assists: report.userAssists, minutes: report.userMinutes,
  })
  player.fitness = clamp(player.fitness - 3, 0, 100)
  player.reputation.national = clamp(player.reputation.national + 1 + report.userGoals, 0, 100)
}

function recordCup(w: WorldState, live: Live, fixture: Fixture, report: MatchReport) {
  const cup = w.international!.cup!
  const game: CupGame = {
    ...(fixture.neutral ? { neutral: true } : {}),
    home: report.homeId, away: report.awayId, week: w.week, a: report.homeGoals, b: report.awayGoals,
    minutes: report.userMinutes, goals: report.userGoals,
  }
  if (fixture.round > 6 || game.a !== game.b) {
    const result = decide(w, fixture)
    game.winner = result.winnerId
    if (result.extra) game.extra = result.extra
    if (result.penalties) game.penalties = result.penalties
  }
  cup.games.splice(live.slot, 0, game)
  if (fixture.round === competitionWeeks.continental.length) cup.champion = game.winner
  continentalRewards(w, game, fixture.round)
  const p = w.players[w.playerId]
  if (game.neutral || game.away === w.clubId) p.fitness = clamp(p.fitness - 5, 0, 100)
}

function recap(w: WorldState, live: Live, report: MatchReport) {
  const label = live.fixtureId.startsWith('national:world:') ? '世界大赛 · ' + worldStage(w.week)
    : live.tier ? '国家队' : '洲际杯'
  const title = w.season + ' 第' + w.week + '周 · ' + label + ' · ' +
    report.homeName + ' ' + report.homeGoals + '–' + report.awayGoals + ' ' + report.awayName
  const lines = report.events.filter(e => e.type === 'goal' || e.type === 'injury' || e.isUser)
    .slice(0, 12).map(e => e.minute + '′ ' + e.text)
  const recent = w.international!.recent ??= []
  recent.unshift({ title, lines })
  if (recent.length > 8) recent.length = 8
}

export function finishInternational(w: WorldState, report: MatchReport | null): boolean {
  const live = w.international?.live
  if (!live || report?.status !== 'final' || report.fixtureId !== live.fixtureId) return false
  const fixture = w.fixtures[live.fixtureId]
  if (live.tier) recordNational(w, live, report)
  else recordCup(w, live, fixture, report)
  recap(w, live, report)
  const opponent = w.clubs[live.opponent.id]
  if (opponent.leagueId === 'guest') delete w.clubs[opponent.id]
  for (const id of [...opponent.squadIds, ...live.squad ?? []]) {
    if (id.startsWith('guest:')) delete w.players[id]
  }
  delete w.fixtures[live.fixtureId]
  delete w.international!.live
  return true
}
