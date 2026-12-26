import { computeLeagueTable, fixtureDayOf, foreignDivision, generateFixtures, leagueRules, nationOf } from '../domain'
import type { CupTeam, Fixture, League, WorldState } from '../domain'
import { createRng } from '../lib'

type CountryState = NonNullable<NonNullable<WorldState['international']>['pyramid']>[string]

export function divisions(w: WorldState, code: string) {
  const { movement } = leagueRules(code)
  const catalog = [...foreignDivision(code), ...foreignDivision(code, 2)]
  const teams = new Map(catalog.map(team => [team.id, team]))
  const prior = w.international?.pyramid?.[code]
  const ids = catalog.map(t => t.id)
  const state: CountryState = prior ?? { top: ids.slice(0, 20), lower: ids.slice(20), scores: {} }
  const leagues: Record<string, League> = {}
  for (const tier of [1, 2]) {
    const id = 'league:' + code + ':' + tier
    const clubIds = tier === 1 ? state.top : state.lower
    leagues[id] = { id, tier, clubIds, countryCode: code, nameZh: nationOf(code), reputation: 60,
      promotionSlots: tier === 2 ? movement : 0, relegationSlots: tier === 1 ? movement : 0 }
  }
  return { leagues, teams, state }
}

function score(w: WorldState, f: Fixture, teams: Map<string, CupTeam>): [number, number] {
  const rng = createRng(w.seed, 'foreign-result', f.id)
  const gap = (teams.get(f.homeId)!.strength - teams.get(f.awayId)!.strength) / 28
  return [rng.poisson(Math.max(0.2, 1.48 + gap)), rng.poisson(Math.max(0.2, 1.16 - gap))]
}

export function foreignCalendar(w: WorldState, code: string, complete = false) {
  const { leagues, teams, state } = divisions(w, code)
  const fixtures = generateFixtures(leagues, w.seed, w.season)
  for (const f of Object.values(fixtures)) {
    if (!complete && (f.week > w.week || (f.week === w.week && fixtureDayOf(f) >= w.day))) continue
    const result = state.scores[f.id] ?? score(w, f, teams)
    f.homeGoals = result[0]
    f.awayGoals = result[1]
    f.status = 'played'
  }
  return { leagues, fixtures, teams }
}

/** 按需展开一国赛程，不创建背景球员。与跨国签约使用同一组已有比分。 */
export function foreignStandings(w: WorldState, code: string, tier: number) {
  const id = 'league:' + code + ':' + tier
  if (w.leagues[id]) return computeLeagueTable(w, id).map(row => ({ ...row, name: w.clubs[row.clubId].nameZh }))
  const { leagues, fixtures, teams } = foreignCalendar(w, code)
  return computeLeagueTable({ ...w, leagues, fixtures }, id).map(row => ({ ...row, name: teams.get(row.clubId)!.name }))
}

export function saveStandings(w: WorldState, code: string) {
  const pyramid = w.international!.pyramid ??= {}
  const scores: CountryState['scores'] = {}
  for (const f of Object.values(w.fixtures)) {
    if (f.status === 'played') scores[f.id] = [f.homeGoals!, f.awayGoals!]
  }
  const { top, lower } = divisionIds(w)
  pyramid[code] = { ...pyramid[code], top, lower, scores }
}

export function divisionIds(w: WorldState) {
  const leagues = Object.values(w.leagues)
  return { top: leagues.find(l => l.tier === 1)!.clubIds, lower: leagues.find(l => l.tier === 2)!.clubIds }
}
