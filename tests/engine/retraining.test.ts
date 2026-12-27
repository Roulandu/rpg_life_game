import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { foreignOffers, signAbroad, careerAction, playDay, startChallenge } from '../../src/engine'
import { applyDailyTraining } from '../../src/engine/training'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

function training(age = 20) {
  const w = readyWorld(1)
  const p = w.players[w.playerId]
  p.age = age
  p.birthYear = w.season - age
  expect(careerAction(w, { type: 'learnPosition', position: 'DM' })).toBeTruthy()
  return w
}

it('伤停和恢复日暂停，技术加一、战术加二，同日只计一次，取消不篡改主位置', () => {
  const w = training()
  const p = w.players[w.playerId]
  const data = w.office!.retraining!
  expect(careerAction(w, { type: 'trialPosition' })).toBeNull()
  p.injury = { kind: '拉伤', severity: 1, daysLeft: 2 }
  applyDailyTraining(w, 'tactical')
  expect(data.plan!.points).toBe(0)
  p.injury = null
  applyDailyTraining(w, 'recovery')
  expect(data.plan!.points).toBe(0)
  w.day++
  applyDailyTraining(w, 'technical')
  applyDailyTraining(w, 'technical')
  expect(data.plan!.points).toBe(1)
  w.day++
  applyDailyTraining(w, 'tactical')
  expect(data.plan!.points).toBe(3)
  expect(careerAction(w, { type: 'cancelPosition' })).toBeTruthy()
  expect(p.position).toBe('CM')
  expect(data.plan).toBeUndefined()
  for (const position of ['CM', 'bogus' as 'ST'] as const) {
    expect(careerAction(w, { type: 'learnPosition', position })).toBeNull()
  }
})

function requestTrial() {
  const w = training(32)
  w.weekPlan.training = 'tactical'
  for (let i = 0; i < 3; i++) playDay(w, { autoResolve: true })
  expect(w.office!.retraining!.plan!.points).toBe(8)
  expect(careerAction(w, { type: 'trialPosition' })).toBeTruthy()
  expect(careerAction(w, { type: 'trialPosition' })).toBeNull()
  expect(careerAction(w, { type: 'confirmPosition' })).toBeNull()
  return w
}

it('联赛开球按新位置选人，重载和跳过同分，恢复旧位置，正式转型保留履历且老将只奖一次', () => {
  const w = requestTrial()
  for (let i = 0; i < 4 && !w.pendingDayPlan; i++) playDay(w, { autoResolve: false })
  expect(w.lastMatch?.status).toBe('live')
  expect(w.players[w.playerId].position).toBe('DM')
  expect(careerAction(w, { type: 'cancelPosition' })).toBeNull()
  const copy = importWorld(exportWorld(w))
  for (const game of [copy, w]) {
    playDay(game, { autoResolve: true })
    const p = game.players[game.playerId]
    const data = game.office!.retraining!
    expect(game.lastMatch!.userPosition).toBe('DM')
    expect(p.position).toBe('CM')
    expect(data.trials).toHaveLength(1)
    expect(data.plan!.minutes).toBe(game.lastMatch!.userMinutes)
    const technique = p.attributes.technique
    const mental = p.attributes.mental
    const injury = structuredClone(p.injury)
    expect(careerAction(game, { type: 'confirmPosition' })).toBeTruthy()
    expect(p.position).toBe('DM')
    expect(p.attributes.technique).toBe(technique)
    expect(p.injury).toEqual(injury)
    expect(p.attributes.mental).toBe(Math.min(96, mental + 2))
    expect(careerAction(game, { type: 'switchPosition', position: 'CM' })).toBeNull()
    game.week++
    expect(careerAction(game, { type: 'switchPosition', position: 'CM' })).toBeTruthy()
    expect(p.attributes.mental).toBe(Math.min(96, mental + 2))
    expect(data.changes).toHaveLength(2)
    expect(importWorld(exportWorld(game)).office!.retraining).toEqual(data)
  }
  expect(copy.office!.retraining).toEqual(w.office!.retraining)
  expect(copy.lastMatch!.homeGoals).toBe(w.lastMatch!.homeGoals)
  expect(copy.lastMatch!.awayGoals).toBe(w.lastMatch!.awayGoals)
})

it('受伤未登场不能转型，退役后不得再操作', () => {
  const w = requestTrial()
  w.players[w.playerId].injury = { kind: '膝伤', severity: 2, daysLeft: 15 }
  while (w.week === 1) playDay(w, { autoResolve: true })
  expect(w.office!.retraining!.plan!.minutes).toBe(0)
  expect(w.players[w.playerId].position).toBe('CM')
  expect(careerAction(w, { type: 'confirmPosition' })).toBeNull()
  w.retired = true
  expect(careerAction(w, { type: 'cancelPosition' })).toBeNull()
})

it('门将挑战期不允许换位刷首发，挑战终局后可以学习', () => {
  const w = readyWorld()
  w.players[w.playerId].position = 'GK'
  startChallenge(w, 'keeper')
  const action = { type: 'learnPosition', position: 'ST' } as const
  expect(careerAction(w, action)).toBeNull()
  Object.assign(w.office!.challenges!.current!, { status: 'lost', finished: w.season })
  expect(careerAction(w, action)).toBeTruthy()
})

it('训练属于球员，跨国签约和读档后保留日进度与目标', () => {
  const w = training()
  applyDailyTraining(w, 'tactical')
  const offer = foreignOffers(w)[0]
  const before = structuredClone(w.office!.retraining)
  expect(signAbroad(w, offer.id, createLeaguesAndClubs(w.seed, offer.clubId))).toBeTruthy()
  expect(w.clubId).toBe(offer.clubId)
  expect(importWorld(exportWorld(w)).office!.retraining).toEqual(before)
})

it('落选保留适应进度，不累计替补席分钟，可重新申请', () => {
  const w = requestTrial()
  const p = w.players[w.playerId]
  p.fitness = 1
  p.injury = null
  w.weekPlan.training = 'technical'
  while (w.week === 1) playDay(w, { autoResolve: true })
  expect(w.lastMatch?.userPlayed).toBe(false)
  expect(w.office!.retraining!.plan).toMatchObject({ points: 8, minutes: 0, requested: false })
  expect(w.office!.retraining!.trials).toHaveLength(0)
  expect(careerAction(w, { type: 'trialPosition' })).toBeTruthy()
})
