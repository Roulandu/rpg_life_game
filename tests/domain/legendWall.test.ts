import { expect, it } from 'vitest'
import { wallProgress, initialShirts, shirtOffer, buildMatchLineups } from '../../src/domain'
import { decorated } from '../fixtures/legendWall'
import { careerAction } from '../../src/engine'

it('按同队有效赛季核验球迷、表现与冠军，不借用国家队、转出混合季或其他俱乐部', () => {
  const w = decorated(4)
  const p = w.players[w.playerId]
  const fan = Object.values(w.relationships).find(r => r.role === 'fan')!
  expect(wallProgress(w)).toMatchObject({ qualifies: true, apps: 104, years: 4 })
  fan.trust = 20
  p.reputation.fanbase = 20
  expect(wallProgress(w).qualifies).toBe(false)
  fan.trust = 70
  for (const s of w.seasonSummaries) Object.assign(s, { goals: 1, assists: 0, averageRating: 6, awards: ['世界大赛冠军'] })
  expect(wallProgress(w).qualifies).toBe(false)
  w.seasonSummaries[0].awards.push('国内杯冠军')
  expect(wallProgress(w).qualifies).toBe(true)
  w.seasonSummaries[1].clubId = 'another'
  expect(wallProgress(w).qualifies).toBe(false)
  w.office!.transfers = [{ thread: 'a', kind: '签约', season: w.season - 1, week: 18, day: 2, wage: 1,
    fromId: 'old', toId: w.clubId, from: '旧队', to: '现队', bonus: 0, commission: 0, fee: 0 }]
  expect(wallProgress(w).years).toBe(2)
})

it('封号后新注册和比赛阵容避让，其他俱乐部不受影响', () => {
  const w = decorated()
  w.retired = true
  const club = w.clubs[w.clubId]
  const number = w.office!.shirts!.byId[w.playerId]
  careerAction(w, { type: 'legend', id: 'join' })
  careerAction(w, { type: 'legend', id: 'seal' })
  const reg = initialShirts(club, w.office!.wall)
  expect(Object.values(reg.byId)).not.toContain(number)
  expect(shirtOffer(w, number)).toBeNull()
  const away = Object.values(w.clubs).find(c => c.id !== club.id)!
  expect(initialShirts(away, w.office!.wall)).toEqual(initialShirts(away))
  w.office!.shirts = reg
  const lineup = buildMatchLineups(w, { homeId: club.id, awayId: away.id, userPlayed: true })
  expect(lineup.home.map(p => p.number)).not.toContain(number)
})
