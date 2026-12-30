import { expect, it } from 'vitest'
import { challengeOptions, overall, cupDraw, cupQualified, type ChallengeId } from '../../src/domain'
import { careerAction, endSeason, playDay, startChallenge, updateChallenge } from '../../src/engine'
import { generateWorld } from '../../src/world'
import { exportWorld, importWorld } from '../../src/db'
import { testOptions, TEST_NOW } from '../fixtures/career'

function start(id: ChallengeId) {
  const w = generateWorld(challengeOptions(testOptions({ challenge: id, seed: 42 })), TEST_NOW)
  startChallenge(w, id)
  return w
}

it('90 天内续约有效，挑战锁定，逾期无法翻盘', () => {
  for (const sign of [true, false]) {
    const w = start('contract')
    expect(careerAction(w, { type: 'renew' })).toBeNull()
    w.players[w.playerId].seasonStats.appearances = 3
    w.week = 13
    w.day = 6
    if (sign) expect(careerAction(w, { type: 'renew' })).toBeTruthy()
    playDay(w, { autoResolve: true })
    if (!sign) careerAction(w, { type: 'renew' })
    playDay(w, { autoResolve: true })
    expect(w.office!.challenges!.current!.status).toBe(sign ? 'won' : 'lost')
    expect(w.retired).toBeFalsy()
  }
})

it.each(['comeback', 'bench', 'money', 'keeper'] as const)('%s 依首发次数、期限和原队结算', id => {
  for (const win of [false, true]) {
    const w = start(id)
    const p = w.players[w.playerId]
    if (id === 'comeback') {
      expect(p.injury).toBeTruthy()
      w.season++
    }
    if (id === 'bench') expect(w.clubId).toBe('club:ENG:1:01')
    if (id === 'keeper') {
      expect(p.position).toBe('GK')
      expect(w.clubs[w.clubId].squadIds.some(k => w.players[k].injury?.daysLeft === 56)).toBe(true)
    }
    p.seasonStats.starts = win ? 16 : 0
    w.week = id === 'keeper' ? 8 : w.totalWeeks
    w.day = 7
    if (id === 'keeper') updateChallenge(w, true)
    else endSeason(w)
    expect(w.office!.challenges!.current!.status).toBe(win ? 'won' : 'lost')
  }
})

it('余额不能替代首发次数，转出豪门无法在新队刷首发', () => {
  const w = start('money')
  w.finance.balance += 1800000
  w.finance.debt = 1
  updateChallenge(w)
  expect(w.office!.challenges!.current!.status).toBe('active')
  w.finance.debt = 0
  updateChallenge(w)
  expect(w.office!.challenges!.current!.status).toBe('active')
  w.players[w.playerId].seasonStats.starts = 12
  updateChallenge(w)
  expect(w.office!.challenges!.current!.status).toBe('won')
  const b = start('bench')
  b.clubId = 'club:ENG:1:04'
  b.players[b.playerId].seasonStats.starts = 20
  updateChallenge(b)
  expect(b.office!.challenges!.current!.status).toBe('lost')
})

it('保级从真实末十轮开始，换季前按降级名单判定，存档往返', () => {
  const w = start('rescue')
  expect(w.week).toBe(29)
  const club = w.clubs[w.clubId]
  const rounds = Object.values(w.fixtures).filter(f => f.competitionId === club.leagueId &&
    [f.homeId, f.awayId].includes(club.id) && f.status === 'played')
  expect(rounds).toHaveLength(28)
  for (const relegated of [true, false]) {
    const copy = importWorld(exportWorld(w))
    updateChallenge(copy, true, { relegated, awards: [] })
    expect(copy.office!.challenges!.current!.status).toBe(relegated ? 'lost' : 'won')
  }
})

it('小国之光必须本人参与资格赛且进入八强', () => {
  for (const played of [false, true]) {
    const w = start('nation')
    w.season = 2029
    const cup = cupDraw(42, w.season)
    for (const g of cup.games) {
      g.score = g.away === 'CHN' ? [0, 2] : [2, 0]
      if ([g.home, g.away].includes('CHN')) g.played = played
    }
    expect(cupQualified(cup)).toContain('CHN')
    w.office!.worldCups = [cup]
    updateChallenge(w)
    expect(w.office!.challenges!.current!.status).toBe(played ? 'won' : 'lost')
  }
})

it('最后一舞从 35 岁开始，退役当季冠军优先，普通荣誉不算冠军', () => {
  for (const win of [false, true]) {
    const w = start('dance')
    expect(w.players[w.playerId].age).toBe(35)
    w.retired = true
    updateChallenge(w, true, { relegated: false, awards: [win ? '国内杯冠军' : '金球奖'] })
    expect(w.office!.challenges!.current!.status).toBe(win ? 'won' : 'lost')
  }
})

it('进入竞争的剧本不能因开局能力缺口而长期无法上场', () => {
  for (const id of ['comeback', 'keeper', 'bench', 'rescue'] as const) {
    const w = start(id)
    const p = w.players[w.playerId]
    expect(overall(p), id).toBeGreaterThanOrEqual(w.clubs[w.clubId].strength.overall - 9)
  }
})

it('联赛日历与挑战倒计时同步，重复初始化被拒绝', () => {
  const w = start('contract')
  expect(() => startChallenge(w, 'money')).toThrow()
  playDay(w, { autoResolve: true })
  expect(w.office!.challenges!.current!.progress).toContain('第 2/90 天')
})
