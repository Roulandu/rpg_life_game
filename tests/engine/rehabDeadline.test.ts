import {expect,it} from 'vitest'
import {officeDeadline} from '../../src/engine'
import {readyWorld} from '../fixtures/matchday'

it('康复期间合约到期前的最后一天是截止日，查询不续约也不推进日期',()=>{
  const w=readyWorld()
  const player=w.players[w.playerId]
  player.injury={kind:'扭伤',daysLeft:21,severity:2}
  w.week=w.totalWeeks
  w.day=6
  player.contract.endSeason=w.season
  expect(officeDeadline(w)).toBe(false)
  w.day=7
  expect(officeDeadline(w)).toBe(true)
  expect(officeDeadline(w)).toBe(true)
  expect(w.day).toBe(7)
  expect(player.contract.endSeason).toBe(w.season)
  expect(player.injury.daysLeft).toBe(21)
})
