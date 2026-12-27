import { readyWorld } from './matchday'

export function saveV47() {
  const w = readyWorld(4)
  w.version = 47
  w.engineVersion = '0.59.0'
  const club = w.clubs[w.clubId]
  const base = { clubId: club.id, clubName: club.nameZh, tier: 2, appearances: 25,
    goals: 7, assists: 3, averageRating: 7.1 }
  w.seasonSummaries = [
    { ...base, season: 2024, leaguePosition: 1, awards: ['国内杯冠军', '英格兰次级联赛冠军', '联赛金靴'] },
    { ...base, season: 2025, leaguePosition: 2, awards: ['国内杯冠军'] },
  ]
  delete w.office!.museum
  return w
}
