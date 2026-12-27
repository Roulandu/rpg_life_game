import { fixtureDayOf } from '../../src/domain'
import { startUserMatch } from '../../src/engine'
import { generateWorld } from '../../src/world'
import { testOptions, TEST_NOW } from './career'

export function lastRound(tier = 2, seed = 42) {
  const w = generateWorld(testOptions({ seed, clubId: 'club:ENG:' + tier + ':04' }), TEST_NOW)
  const league = w.leagues[w.clubs[w.clubId].leagueId]
  const all = Object.values(w.fixtures).filter(f => f.competitionId === league.id)
  const fixture = all.find(f => f.round === 38 && [f.homeId, f.awayId].includes(w.clubId))!
  for (const f of all.filter(f => f.round < 38)) {
    f.status = 'played'
    f.homeGoals = f.round % 3
    f.awayGoals = f.round % 2
  }
  w.week = fixture.week
  w.day = fixtureDayOf(fixture)
  const report = startUserMatch(w, fixture)
  return { w, league, fixture, report }
}
