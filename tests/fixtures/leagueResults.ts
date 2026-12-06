import type { Fixture, WorldState } from '../../src/domain'

export type LeagueResult = readonly [homeId: string, awayId: string, homeGoals: number, awayGoals: number]

/**
 * 把某个联赛本季的赛程整批换成给定的已结束比分，其余联赛与未开赛场次不受影响。
 * 积分榜只按 competitionId + season 过滤，所以这样能构造出确定的并列局面。
 */
export function withOnlyLeagueResults(
  world: WorldState,
  leagueId: string,
  results: readonly LeagueResult[],
): WorldState {
  const fixtures: Record<string, Fixture> = {}
  for (const fixture of Object.values(world.fixtures)) {
    if (fixture.competitionId === leagueId && fixture.season === world.season) continue
    fixtures[fixture.id] = fixture
  }
  results.forEach(([homeId, awayId, homeGoals, awayGoals], index) => {
    const id = `fixture:tied:${leagueId}:${index}`
    fixtures[id] = {
      id,
      competitionId: leagueId,
      season: world.season,
      week: 1,
      round: 1,
      day: 1,
      homeId,
      awayId,
      status: 'played',
      homeGoals,
      awayGoals,
    }
  })
  return { ...world, fixtures }
}

/** 两场同样的 1-0：主胜队彼此并列，客负队彼此并列。 */
export function tiedResults(league: { clubIds: string[] }): LeagueResult[] {
  const [c0, c1, c2, c3] = league.clubIds
  return [
    [c0!, c1!, 1, 0],
    [c2!, c3!, 1, 0],
  ]
}
