import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { coachProfile, contactKey, type WorldState } from '../../src/domain'
import { careerAction, careerOffers, foreignOffers, selectionAdvice, signAbroad } from '../../src/engine'
import { coachingLesson } from '../../src/engine/coaching'
import { officeSunday } from '../../src/engine/office'
import { applyDailyTraining } from '../../src/engine/training'
import { returnLoan } from '../../src/engine/transfers'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

function review(w: WorldState, lose: boolean) {
  w.week = 12
  w.day = 7
  for (const f of Object.values(w.fixtures)) {
    if (f.competitionId !== w.clubs[w.clubId].leagueId || f.week > 12) continue
    f.status = 'played'
    f.homeGoals = Number((w.clubId === f.homeId) !== lose)
    f.awayGoals = 1 - f.homeGoals
  }
  officeSunday(w)
}

it('连续低迷后换帅，前任约定和信任隔离，新帅可重新竞争，归队保持身份', () => {
  const w = readyWorld(1)
  const club = w.clubs[w.clubId]
  const old = club.coach
  const contact = Object.values(w.relationships).find(r => r.role === 'coach')!
  w.week = 12
  const key = contactKey(contact, club.id)
  expect(careerAction(w, { type: 'visit', id: contact.id })).toBeTruthy()
  expect(careerAction(w, { type: 'coachPlan', id: old.id })).toBeTruthy()
  review(w, true)
  const next = club.coach
  expect(next.id).not.toBe(old.id)
  expect(coachProfile(w.seed, next.id).title).not.toBe(coachProfile(w.seed, old.id).title)
  expect(w.office!.connections![key].due).toBeUndefined()
  expect(w.office!.connections![key].entries[0]).toContain('换帅')
  const relation = Object.values(w.relationships).find(r => r.role === 'coach')!
  expect(relation.name).toBe(next.name)
  expect(relation.trust).toBeLessThan(contact.trust)
  expect(relation.id).not.toBe(contact.id)
  expect(careerAction(w, { type: 'coachPlan', id: old.id })).toBeNull()
  expect(careerAction(w, { type: 'coachPlan', id: next.id })).toBeTruthy()
  officeSunday(w)
  expect(w.office!.coaching!.changes).toHaveLength(1)
  expect(w.news.some(n => n.title.includes('换帅'))).toBe(true)
  w.week = 19
  w.day = 1
  const loan = foreignOffers(w)[0]
  expect(signAbroad(w, loan.loanId, createLeaguesAndClubs(w.seed, loan.clubId))).toBeTruthy()
  const back = importWorld(exportWorld(w))
  expect(returnLoan(back)).toBeTruthy()
  expect(back.clubs[club.id].coach).toEqual(next)
  expect(importWorld(exportWorld(back)).relationships[relation.id]).toEqual(relation)
})

it('成绩好时留任，国内和海外报价都体现具体教练偏好', () => {
  const w = readyWorld()
  for (const offer of [...careerOffers(w), ...foreignOffers(w)]) {
    expect(offer.fit.philosophy).toBe(coachProfile(w.seed, 'coach:' + offer.clubId).title)
    expect(Number.isFinite(offer.fit.coachBonus)).toBe(true)
  }
  const old = w.clubs[w.clubId].coach
  review(w, false)
  expect(w.clubs[w.clubId].coach).toEqual(old)
})

it('接受角色改造须跟随当前主帅，伤停和重复课不记，六课提高专项、信任与竞争分', () => {
  const w = readyWorld(42)
  const id = w.clubs[w.clubId].coach.id
  const p = w.players[w.playerId]
  const info = coachProfile(w.seed, id)
  p.potential = 60
  const trust = selectionAdvice(w).trust
  const value = p.attributes[info.attr]
  expect(careerAction(w, { type: 'coachPlan', id: 'wrong' })).toBeNull()
  expect(careerAction(w, { type: 'coachPlan', id })).toBeTruthy()
  expect(careerAction(w, { type: 'coachPlan', id })).toBeNull()
  const plan = w.office!.coaching!.plans[0]
  applyDailyTraining(w, 'recovery')
  p.injury = { daysLeft: 1, kind: '拉伤', severity: 1 }
  applyDailyTraining(w, info.focus)
  expect(plan.lessons).toBe(0)
  p.injury = null
  for (let day = 1; day <= 5; day++) {
    w.day = day
    applyDailyTraining(w, info.focus)
    applyDailyTraining(w, info.focus)
  }
  expect(plan.lessons).toBe(5)
  w.week++
  w.day = 1
  const before = selectionAdvice(w).score
  applyDailyTraining(w, info.focus)
  expect(plan.lessons).toBe(6)
  expect(selectionAdvice(w).trust).toBeGreaterThan(trust)
  expect(p.attributes[info.attr]).toBe(value + 1)
  expect(selectionAdvice(w).score).toBeGreaterThan(before)
  expect(importWorld(exportWorld(w)).office!.coaching).toEqual(w.office!.coaching)
})

it('相同成绩换帅人选一致，离境联赛保留新帅和个人转型进度', () => {
  const w = readyWorld(1)
  const other = readyWorld(1)
  review(w, true)
  review(other, true)
  const club = w.clubs[w.clubId]
  expect(club.coach).toEqual(other.clubs[other.clubId].coach)
  expect(careerAction(w, { type: 'coachPlan', id: club.coach.id })).toBeTruthy()
  w.week = 19
  w.day = 1
  const offer = foreignOffers(w)[0]
  expect(signAbroad(w, offer.id, createLeaguesAndClubs(w.seed, offer.clubId))).toBeTruthy()
  const next = importWorld(exportWorld(w))
  expect(next.departed!.ENG.clubs[club.id].coach).toEqual(club.coach)
  expect(next.office!.coaching!.plans[0].id).toBe(club.coach.id)
  next.departed!.ENG.clubs[club.id].coach.id = 'coach:' + club.id + ':2026:24:3'
  expect(() => importWorld(exportWorld(next))).toThrow()
})

it('三季任期到期可平稳交接，按本任哲学给专项成长加成，不重复换帅', () => {
  const w = readyWorld(1)
  const id = w.clubs[w.clubId].coach.id
  const info = coachProfile(w.seed, id)
  expect(coachingLesson(w, info.focus)).toBe(1.08)
  expect(coachingLesson(w, 'recovery')).toBe(1)
  review(w, false)
  w.week = 38
  for (const season of [w.season - 2, w.season - 1]) {
    w.seasonSummaries.push({ season, clubId: w.clubId, clubName: '母队', tier: 2, leaguePosition: 4,
      appearances: 20, goals: 3, assists: 8, averageRating: 7, awards: [] })
  }
  officeSunday(w)
  officeSunday(w)
  expect(w.office!.coaching!.changes).toHaveLength(1)
  expect(w.office!.coaching!.changes[0]).toMatchObject({ previous: id, reason: '任期届满' })
})

it('第六课传授一次位置绝技，同日重入无奖励', () => {
  const w = readyWorld()
  const id = w.clubs[w.clubId].coach.id
  const focus = coachProfile(w.seed, id).focus
  careerAction(w, { type: 'coachPlan', id })
  for (let d = 1; d <= 6; d++) {
    w.day = d
    coachingLesson(w, focus)
  }
  const p = w.players[w.playerId]
  expect(p.moves?.filter(m => m.level === 1)).toHaveLength(1)
  const moves = structuredClone(p.moves)
  coachingLesson(w, focus)
  expect(p.moves).toEqual(moves)
})
