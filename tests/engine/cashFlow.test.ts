import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, foreignOffers, playDay, signAbroad } from '../../src/engine'
import { accrueDailyFinance, postWeeklyLedger } from '../../src/engine/financeDaily'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

it('周中签约、雇员和周薪在入账前读档，分类按各自实际天数计算', () => {
  const w = readyWorld()
  w.players[w.playerId].contract.wageWeekly = 70000
  for (let i = 0; i < 3; i++) accrueDailyFinance(w)
  w.finance.sponsorships.push({ name: '测试', weekly: 14000, endSeason: w.season })
  w.staff = [{ id: 'doctor', name: 'M', nameZh: '队医甲', role: 'doctor', weeklyCost: 7000,
    quality: 80, hiredDay: 4 }]
  for (let i = 3; i < 7; i++) accrueDailyFinance(w)
  const loaded = importWorld(exportWorld(w))
  const paid = postWeeklyLedger(loaded)
  const row = loaded.finance.statements![0]
  expect(row.details).toMatchObject({ salary: 70000, sponsorship: 8000, staff: 4000, tax: 0, otherExpense: 0 })
  expect(row.details).not.toHaveProperty('living')
  expect(row.income - row.expense).toBe(paid.net)
  expect(loaded.finance.ledger.filter(e => e.type === 'wage')).toHaveLength(1)
})

it('签字费、佣金、特训分列且不重复记账', () => {
  const w = readyWorld(1)
  w.finance.balance = 3000000
  const offer = foreignOffers(w)[0]
  signAbroad(w, offer.id, createLeaguesAndClubs(w.seed, offer.clubId))
  expect(careerAction(w, { type: 'camp' })).toBeTruthy()
  const row = w.finance.statements![0]
  expect(row.details).toMatchObject({ signing: offer.bonus, commission: offer.agent.commission,
    activity: 30000 })
  expect(row.income - row.expense).toBe(offer.agent.net - 30000)
})

it('20 季 5320 日现金与欠款合法，每季报表净额对应资金实际变动', () => {
  let w = readyWorld(42)
  let count = 0
  for (let i = 0; i < 20; i++) {
    const season = w.season
    const start = w.finance.balance - (w.finance.debt ?? 0)
    while (w.season === season && !w.retired) {
      w.weekPlan.training = w.players[w.playerId].fitness < 90 ? 'recovery' : 'technical'
      w.weekPlan.extra = 'rest'
      playDay(w, { autoResolve: true })
      const { balance, debt = 0 } = w.finance
      if (Math.min(balance, debt) !== 0 || !Number.isSafeInteger(balance - debt)) throw Error('非法现金或欠款')
      count++
    }
    const months = w.finance.statements!.filter(r => r.season === season)
    expect(months.every(row => row.details && row.details.tax === row.tax)).toBe(true)
    expect(months.reduce((net, r) => net + r.income - r.expense, 0)).toBe(w.finance.balance - (w.finance.debt ?? 0) - start)
    if (i % 5 === 4) w = importWorld(exportWorld(w))
  }
  expect(count).toBe(5320)
}, 120000)