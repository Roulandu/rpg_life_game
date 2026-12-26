import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, careerOffers, endSeason, foreignOffers, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { recordDeal } from '../../src/engine/transferLog'
import { readyWorld } from '../fixtures/matchday'

it('同一报价议价与成交串联，新闻清空后仍保留原薪和真实佣金', () => {
  const w = readyWorld(42)
  const first = careerOffers(w)[0]
  const fromId = w.clubId
  careerAction(w, { type: 'negotiate', id: first.id })
  const next = careerOffers(w)[0]
  expect(next.wage).toBeGreaterThan(first.wage)
  careerAction(w, { type: 'accept', id: next.id })
  expect(careerAction(w, { type: 'accept', id: next.id })).toBeNull()
  w.news = []
  const log = importWorld(exportWorld(w)).office?.transfers
  expect(log).toHaveLength(2)
  expect(log?.[1]).toMatchObject({ thread: first.id, kind: '加薪', previous: first.wage, wage: next.wage })
  expect(log?.[0]).toMatchObject({ thread: first.id, kind: '签约', fromId, toId: w.clubId,
    wage: next.wage, fee: next.fee, bonus: next.bonus, commission: next.agent.commission })
})

it('拒绝和失效操作不造成虚假签约', () => {
  const w = readyWorld()
  const id = careerOffers(w)[0].id
  careerAction(w, { type: 'decline', id })
  expect(careerAction(w, { type: 'accept', id })).toBeNull()
  expect(w.office?.transfers?.map(e => e.kind)).toEqual(['拒绝'])
})

it('海外记录在原联赛卸载后仍留存，议价与签约使用相同编号', () => {
  const w = readyWorld(42)
  const old = w.clubs[w.clubId]
  const first = foreignOffers(w)[0]
  careerAction(w, { type: 'negotiateAbroad', id: first.id })
  const bid = foreignOffers(w)[0]
  signAbroad(w, bid.id, createLeaguesAndClubs(w.seed + w.season, bid.clubId))
  const log = importWorld(exportWorld(w)).office?.transfers
  expect(log?.[0]).toMatchObject({ from: old.nameZh, to: w.clubs[w.clubId].nameZh, wage: bid.wage, thread: first.id })
  expect(log?.[1]).toMatchObject({ previous: first.wage, wage: bid.wage, thread: first.id })
})

it('租借与到期回归方向相反且无签字费', () => {
  const w = readyWorld(42)
  const loan = careerOffers(w).find(o => o.loan)!
  const parent = w.clubId
  careerAction(w, { type: 'accept', id: loan.id })
  endSeason(w)
  const log = w.office!.transfers
  expect(log?.[1]).toMatchObject({ kind: '租借', fromId: parent, toId: loan.clubId, bonus: 0 })
  expect(log?.[0]).toMatchObject({ kind: '归队', fromId: loan.clubId, toId: parent, thread: loan.id, bonus: 0 })
})

it('预签不确认收入，换季后按相同线程记录免签报到', () => {
  const w = readyWorld(42)
  w.week = w.totalWeeks
  w.players[w.playerId].contract.endSeason = w.season
  const first = careerOffers(w)[0]
  careerAction(w, { type: 'accept', id: first.id })
  expect(w.office?.transfers?.[0]).toMatchObject({ kind: '预签', bonus: 0, commission: 0 })
  endSeason(w)
  expect(w.office?.transfers?.[0]).toMatchObject({ kind: '免签报到', thread: first.id, bonus: first.bonus, fee: 0 })
})

it.each([true, false])('主动续约 %s 时保留最终周薪', manual => {
  const w = readyWorld(42)
  w.players[w.playerId].contract.endSeason = w.season
  if (manual) careerAction(w, { type: 'renew' })
  else endSeason(w)
  expect(w.office?.transfers?.[0]).toMatchObject({ kind: '续约', wage: w.finance.weeklyWage, toId: w.clubId })
})
it('消息滚动到四十条时仍保留已经成交的长期记录', () => {
  const w = readyWorld(42)
  const bid = careerOffers(w)[0]
  careerAction(w, { type: 'accept', id: bid.id })
  for (let i = 1; i <= 45; i++) {
    recordDeal(w, { ...bid, clubId: 'club:ENG:2:04', id: 'offer:' + i }, '拒绝')
  }
  const log = importWorld(exportWorld(w)).office!.transfers!
  expect(log).toHaveLength(41)
  expect(log[0].thread).toBe('offer:45')
  expect(log[39].thread).toBe('offer:6')
  expect(log[40].kind).toBe('签约')
})
