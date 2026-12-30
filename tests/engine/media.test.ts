import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, playDay, sponsorOffer } from '../../src/engine'
import { postMatchReaction } from '../../src/engine/socialStory'
import { readyWorld } from '../fixtures/matchday'

function prepare(id: string) {
  const w = readyWorld(42)
  Object.assign(w.players[w.playerId].reputation, { national: 35, fanbase: 35, media: 50 })
  expect(careerAction(w, { type: 'interview', id })).toBeTruthy()
  return w
}

it('谦逊、自信与争议带来不同声望、队友和品牌反馈，新报价受影响', () => {
  const worlds = ['humble', 'bold', 'provocative'].map(prepare)
  const reps = worlds.map(w => w.players[w.playerId].reputation)
  expect(reps.map(r => r.media)).toEqual([51, 54, 56])
  expect(reps.map(r => r.fanbase)).toEqual([36, 37, 33])
  expect(worlds.map(w => w.office!.publicity!.interest)).toEqual([1, 0, -3])
  expect(worlds.map(w => sponsorOffer(w).weekly)).toEqual([35000, 35000, 9000])
  const trust = worlds.map(w => Object.values(w.relationships).find(r => r.role === 'teammate')!.trust)
  expect(trust[0]).toBeGreaterThan(trust[1])
  expect(trust[1]).toBeGreaterThan(trust[2])
  const w = worlds[2]
  expect(careerAction(w, { type: 'sponsor' })).toBeTruthy()
  w.office!.publicity!.interest = 10
  expect(w.finance.sponsorships[0]?.weekly).toBe(9000)
})

it('争议表态按实际发挥跟进，同场新闻和赛后回应只发生一次', () => {
  const reference = readyWorld(42)
  for (let day = 0; day < 7; day++) playDay(reference, { autoResolve: true })
  for (const good of [true, false]) {
    const w = importWorld(exportWorld(prepare('provocative')))
    const report = { ...reference.lastMatch!, userPlayed: true, userStarted: true, userRating: good ? 8 : 5,
      userGoals: 0, userAssists: 0 }
    postMatchReaction(w, { ...report, fixtureId: 'national:test' })
    expect(w.office!.statement).toBeDefined()
    postMatchReaction(w, report)
    postMatchReaction(w, report)
    expect(w.office!.press!.text).toContain(good ? '兑现' : '质疑')
    expect(w.office!.publicity!.interest).toBe(good ? 1 : -6)
    expect(w.news.filter(n => n.id === 'reaction:' + report.fixtureId)).toHaveLength(1)
    const action = { type: 'debrief', id: 'challenge' } as const
    expect(careerAction(w, action)).toContain('质疑')
    const loaded = importWorld(exportWorld(w))
    expect(careerAction(loaded, action)).toBeNull()
    expect(loaded.office!.publicity!.posts).toHaveLength(3)
  }
})

it('上下限、动态条数与无效表态都有约束', () => {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  Object.assign(p.reputation, { media: 99, fanbase: 1 })
  expect(careerAction(w, { type: 'interview', id: 'invalid' })).toBeNull()
  for (let i = 0; i < 18; i++) {
    w.week = i + 1
    delete w.office!.statement
    p.fitness = 90
    expect(careerAction(w, { type: 'interview', id: 'provocative' })).toBeTruthy()
    expect(careerAction(w, { type: 'interview', id: 'bold' })).toBeNull()
  }
  expect(p.reputation).toMatchObject({ media: 100, fanbase: 0 })
  expect(w.office!.publicity!.posts).toHaveLength(12)
  expect(w.office!.publicity!.interest).toBe(-10)
  expect(w.news.filter(n => n.id.includes(':interview:'))).toHaveLength(18)
})