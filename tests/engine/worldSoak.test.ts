import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { trackedPlayer } from '../../src/domain'
import { careerAction, foreignOffers, foreignStandings, playDay, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

type World = ReturnType<typeof readyWorld>

function checkNumbers(value: unknown, path = 'world') {
  if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('非有限数值 ' + path)
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) checkNumbers(item, path + '.' + key)
  }
}

function verifySeason(w: World) {
  const fixtures = Object.values(w.fixtures)
  const cup = fixtures.filter(f => f.competitionId?.startsWith('cup:'))
  expect(fixtures).toHaveLength(799)
  expect(cup).toHaveLength(39)
  expect(cup.every(f => f.decider && w.clubs[f.decider.winnerId])).toBe(true)
  expect(fixtures.every(f => w.clubs[f.homeId] && w.clubs[f.awayId] && f.status === 'played')).toBe(true)
  for (const league of Object.values(w.leagues)) {
    const pairs = fixtures.filter(f => f.competitionId === league.id)
    expect(new Set(pairs.map(f => f.homeId + '/' + f.awayId)).size).toBe(380)
  }
  const tournament = w.international!.cup!
  expect(tournament.games).toHaveLength(55)
  expect(new Set(tournament.games.map(g => [g.week, g.home, g.away].join('/'))).size).toBe(55)
  expect(tournament.teams.some(t => t.id === tournament.champion)).toBe(true)
  checkNumbers(w)
}

function auditDay(w: World) {
  const { day, week } = w
  if (week === w.totalWeeks && day === 7) verifySeason(w)
  const head = w.finance.ledger[0]
  const before = w.finance.balance - (w.finance.debt ?? 0)
  playDay(w, { autoResolve: true })
  const { balance, debt = 0, ledger } = w.finance
  expect([balance, debt].every(n => Number.isSafeInteger(n) && n >= 0)).toBe(true)
  expect(Math.min(balance, debt)).toBe(0)
  const added = head ? ledger.indexOf(head) : ledger.length
  expect(added).toBeGreaterThanOrEqual(0)
  const entries = ledger.slice(0, added)
  expect(entries.filter(e => e.type === 'wage')).toHaveLength(day === 7 ? 1 : 0)
  expect(balance - debt - before).toBe(entries.reduce((sum, e) => sum + e.amount, 0))
}

function checkpoint(w: World) {
  checkNumbers(w)
  const ids = Object.values(w.clubs).flatMap(c => c.squadIds)
  expect(new Set(ids).size).toBe(ids.length)
  expect(ids.length).toBe(Object.keys(w.players).length)
  expect(Object.values(w.clubs).every(c => c.squadIds.every(id => w.players[id]?.clubId === c.id))).toBe(true)
  const raw = exportWorld(w)
  expect(new TextEncoder().encode(raw).length).toBeLessThan(5_000_000)
  const saved = importWorld(raw)
  expect(saved).toEqual(JSON.parse(JSON.stringify(w)))
  return saved
}

function transfer(w: World) {
  const o = foreignOffers(w)[0]
  const code = o.clubId.split(':')[1]
  const before = [1, 2].map(tier => foreignStandings(w, code, tier))
  const net = w.finance.balance - (w.finance.debt ?? 0)
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect(w.finance.balance - (w.finance.debt ?? 0)).toBe(net + o.agent.net)
  expect(foreignOffers(w)).toEqual([])
  expect([1, 2].map(tier => foreignStandings(w, code, tier))).toEqual(before)
  return checkpoint(w)
}

it('连续五季十次跨国，注册完整、积分连续且每次转会和换季存档低于 5 MB', () => {
  let w = readyWorld(1)
  const person = w.office!.rival!.id
  const partner = w.clubs[w.clubId].squadIds.find(id => !w.players[id].isUser && w.players[id].position === 'ST')!
  expect(careerAction(w, { type: 'partner', id: partner })).toBeTruthy()
  for (let i = 0; i < 5; i++) {
    const season = w.season
    w = transfer(w)
    while (w.week < 19) auditDay(w)
    w = transfer(w)
    while (w.season === season && !w.retired) auditDay(w)
    expect(w.season).toBe(season + 1)
    w = checkpoint(w)
    expect(w.office!.duo!.active).toBe(partner)
    expect(trackedPlayer(w, partner) ?? w.retiredPlayers?.[partner]).toBeTruthy()
    expect(w.office!.rival!.id).toBe(person)
    const original = w.players[person] ?? w.departed?.ENG?.players[person]
    expect(original?.id).toBe(person)
    expect(w.office!.rival!.lastSeason).toBe(season)
  }
  expect(w.seasonSummaries).toHaveLength(5)
}, 60000)
it('五季检查点在序列化前指出非有限数据所在字段，防止错误被 JSON 转成空值', () => {
  const w = readyWorld(1)
  w.players[w.playerId].morale = Number.NaN
  expect(() => checkpoint(w)).toThrow(/非有限数值.*morale/)
})
