import { computeClubStrength, fixtureDayOf } from '../domain'
import type { WorldState } from '../domain'
import { restoreLeague } from './leagueArchive'
import { applyBackgroundMatchStats } from './backgroundStats'
import { settleCupDay } from './domesticCup'
import { foreignCalendar } from './foreignStandings'
import { simulateBackgroundFixture } from './match'

type Destination = Pick<WorldState, 'clubs' | 'leagues' | 'players'>

function moveToSeason(w: WorldState, destination: Destination) {
  for (const player of Object.values(destination.players)) {
    const shift = w.season - player.seasonStats.season
    player.birthYear += shift
    player.contract.startSeason += shift
    player.contract.endSeason += shift
    player.seasonStats.season = w.season
  }
  for (const club of Object.values(destination.clubs)) {
    club.strength = computeClubStrength(club, destination.players)
  }
}

function replayCupWeek(day: WorldState, code: string) {
  const prior = day.international?.pyramid?.[code]?.scores
  for (const f of Object.values(day.fixtures)) {
    if (f.week !== day.week || f.competitionId !== 'cup:' + code) continue
    simulateBackgroundFixture(day, f)
    const saved = prior?.[f.id]
    if (saved) [f.homeGoals, f.awayGoals] = saved
  }
  settleCupDay(day, true)
}

function replayDomesticCup(view: WorldState, code: string) {
  if (view.week === 1 && view.day === 1) return
  settleCupDay({ ...view, week: 1, day: 1 }, true)
  for (let week = 1; week <= view.week; week++) {
    if (week === view.week && view.day <= 3) break
    replayCupWeek({ ...view, week, day: 3 }, code)
  }
}

export function prepareDestination(w: WorldState, destination: Destination, clubId: string) {
  const code = destination.clubs[clubId].countryCode
  const { fixtures, leagues } = foreignCalendar(w, code)
  const resumed = restoreLeague(w, destination, code) || destination === w.loanHome
  moveToSeason(w, destination)
  for (const league of Object.values(destination.leagues)) {
    league.clubIds = leagues[league.id].clubIds
    for (const id of league.clubIds) {
      destination.clubs[id].leagueId = league.id
      destination.clubs[id].tier = league.tier
    }
  }
  const view = { ...w, ...destination, fixtures, clubId }
  for (const f of Object.values(fixtures)) {
    if (f.status !== 'played') continue
    if (resumed && w.international?.pyramid?.[code]?.scores[f.id]) continue
    const day = { ...view, week: f.week, day: fixtureDayOf(f) }
    applyBackgroundMatchStats(day, f, view.clubs[f.homeId], view.clubs[f.awayId])
  }
  replayDomesticCup(view, code)
  return fixtures
}
