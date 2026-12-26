import { expect, it } from 'vitest'
import { careerAction, careerOffers, endSeason, foreignStandings, playDay } from '../../src/engine'
import { foreignOffers, signAbroad } from '../../src/engine/abroad'
import { accrueDailyFinance } from '../../src/engine/financeDaily'
import { createLeaguesAndClubs } from '../../src/world'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

function abroad() {
  const w = readyWorld(42)
  const parent = w.clubId
  const contract = structuredClone(w.players[w.playerId].contract)
  const balance = w.finance.balance
  const offer = foreignOffers(w)[0]
  const host = createLeaguesAndClubs(w.seed + w.season, offer.clubId)
  expect(signAbroad(w, offer.loanId, host)).toBeTruthy()
  expect(w.office!.loan?.parent).toBe(parent)
  expect(w.players[w.playerId].contract).toEqual(contract)
  expect(w.finance.balance).toBe(balance)
  expect(w.finance.ledger.some(e => e.label === '经纪人佣金')).toBe(false)
  expect(w.loanHome!.players[w.playerId]).toBeUndefined()
  expect(w.loanHome!.clubs[parent].squadIds).not.toContain(w.playerId)
  return { w, parent, host: offer.clubId }
}

it('国内租借按日累计双方工资，七天合计恰好一份原周薪', () => {
  const w = readyWorld()
  const loan = careerOffers(w).find(o => o.loan)!
  const wage = w.players[w.playerId].contract.wageWeekly
  careerAction(w, { type: 'accept', id: loan.id })
  for (let i = 0; i < 7; i++) accrueDailyFinance(w)
  expect(w.office!.loan?.hostPaid).toBe(Math.round(wage * 0.6))
  expect(w.office!.loan?.parentPaid).toBe(wage - Math.round(wage * 0.6))
  expect(w.finance.pendingIncome).toBeCloseTo(wage)
})

it('海外租借读档后冬窗回归，原队教练、积分与母队身份连续', () => {
  const { w, parent } = abroad()
  const original = w.loanHome!.clubs[parent]
  while (w.week < 6) playDay(w, { autoResolve: true })
  expect(careerAction(w, { type: 'recall' })).toBeNull()
  const saved = importWorld(exportWorld(w))
  while (saved.week < 19) playDay(saved, { autoResolve: true })
  const table = foreignStandings(saved, 'ENG', 2)
  const balance = saved.finance.balance
  expect(careerAction(saved, { type: 'recall' })).toBeTruthy()
  expect(careerAction(saved, { type: 'recall' })).toBeNull()
  expect(saved.finance.balance).toBe(balance)
  expect(saved.clubId).toBe(parent)
  expect(saved.loanHome).toBeUndefined()
  expect(saved.clubs[parent].coach).toEqual(original.coach)
  expect(saved.clubs[parent].squadIds.filter(id => id === saved.playerId)).toHaveLength(1)
  expect(foreignStandings(saved, 'ENG', 2)).toEqual(table)
  expect(importWorld(exportWorld(saved)).clubId).toBe(parent)
}, 20000)

it('跨国租借期满先保留租入队履历，再以母国升降级结果重建新赛季', () => {
  const { w, parent, host } = abroad()
  const startAge = w.players[w.playerId].age
  endSeason(w)
  const player = w.players[w.playerId]
  expect(player.history.at(-1)?.clubId).toBe(host)
  expect(player.careerStats.at(-1)?.clubId).toBe(host)
  expect(player.age).toBe(startAge + 1)
  expect(player.clubId).toBe(parent)
  expect(w.office!.loan).toBeUndefined()
  expect(w.loanHome).toBeUndefined()
  expect(Object.keys(w.clubs)).toHaveLength(40)
  expect(Object.keys(w.fixtures)).toHaveLength(760)
  expect(w.leagues['league:ENG:1'].clubIds).toEqual(w.international!.pyramid!.ENG.top)
  expect(w.international!.qualified!.every(id => w.clubs[id])).toBe(true)
  playDay(w, { autoResolve: true })
  expect(importWorld(exportWorld(w)).clubId).toBe(parent)
})
it('冬窗租借逐日推进到期后释放暂存阵容，跨季保留母国资格和借出履历', () => {
  const w = readyWorld(42)
  const season = w.season
  const parent = w.clubId
  while (w.week < 19) playDay(w, { autoResolve: true })
  const o = foreignOffers(w)[0]
  signAbroad(w, o.loanId, createLeaguesAndClubs(w.seed + w.season, o.clubId))
  const resumed = importWorld(exportWorld(w))
  for (let i = 0; i < 145 && resumed.season === season; i++) playDay(resumed, { autoResolve: true })
  expect(resumed.season).toBe(season + 1)
  expect(resumed.players[w.playerId].history.at(-1)?.clubId).toBe(o.clubId)
  expect(resumed.loanHome).toBeUndefined()
  expect(resumed.clubId).toBe(parent)
  expect(resumed.international!.qualified!.every(id => resumed.clubs[id])).toBe(true)
  expect(importWorld(exportWorld(resumed)).clubId).toBe(parent)
}, 18000)

it('拒绝损坏的母队联赛映射和重复注册的母国球员', () => {
  const { w, parent } = abroad()
  const home = w.loanHome!
  const squad = home.clubs[parent].squadIds
  squad.push(squad[0])
  expect(() => importWorld(exportWorld(w))).toThrow(/母队/)
  squad.pop()
  const league = home.leagues[home.clubs[parent].leagueId]
  league.clubIds = [...league.clubIds, parent]
  expect(() => importWorld(exportWorld(w))).toThrow(/母队/)
})
