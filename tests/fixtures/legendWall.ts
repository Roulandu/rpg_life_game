import { readyWorld } from './matchday'

export function decorated(years = 6) {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  p.reputation.fanbase = 80
  for (let i = years; i > 0; i--) {
    w.seasonSummaries.push({
      season: w.season - i, clubId: w.clubId, clubName: w.clubs[w.clubId].nameZh, tier: 2,
      leaguePosition: 2, appearances: 26, goals: 4, assists: 1, averageRating: 6.7, awards: [],
    })
  }
  return w
}
