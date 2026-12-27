import { expect, it } from 'vitest'
import { beneficiary, foundationOptions, graduateStatus, recoverFoundation } from '../../src/domain'
import { validFoundation } from '../../src/domain/foundation'
import { readyWorld } from '../fixtures/matchday'

it('项目显示费用、场地前提与资金不足，退役不再出资', () => {
  const w = readyWorld()
  w.finance.balance = 250000
  const options = foundationOptions(w)
  expect(options.find(o => o.id === 'pitch')).toMatchObject({ cost: 250000, reason: '' })
  expect(options.find(o => o.id === 'school')?.reason).toContain('球场')
  w.finance.balance--
  expect(foundationOptions(w).find(o => o.id === 'pitch')?.reason).toContain('不足')
  w.retired = true
  expect(foundationOptions(w)).toEqual([])
})

it('旧档现队与真实转出来源可区分，无账户拒绝资助，优先救助最重伤员', () => {
  const w = readyWorld(42)
  expect(recoverFoundation(w).source).toBe('旧档现队')
  const club = w.clubs[w.clubId]
  w.office!.transfers = [{
    kind: '租借', season: w.season, week: 1, day: 1, fromId: 'club:ENG:2:01', from: '母队',
    to: club.nameZh, toId: club.id, wage: 10000, fee: 0, bonus: 0, commission: 0, thread: 'loan',
  }]
  expect(recoverFoundation(w)).toMatchObject({ source: '转会记录', home: 'club:ENG:2:01' })
  expect(beneficiary(w, 'constructor')).toBeUndefined()
  w.office!.foundation!.home = 'club:missing'
  club.coach.quality = 20
  const [a, b] = club.squadIds.map(id => w.players[id])
  a.injury = { kind: '扭伤', daysLeft: 2, severity: 1 }
  b.injury = { kind: '肩伤', daysLeft: 10, severity: 2 }
  const actions = foundationOptions(w)
  expect(actions.find(o => o.id === 'care')?.target).toBe(b.id)
  expect(actions.find(o => o.id === 'coach')?.reason).toContain('上限')
  expect(actions.find(o => o.id === 'home')?.reason).toContain('账户')
})

it('毕业生失联、退役和重复身份分别处理，拒绝同届多名毕业生', () => {
  const w = readyWorld()
  const d = w.office!.foundation!
  const g = { id: 'academy:2026:' + w.clubId + ':3', name: '学员', team: d.team, club: d.home,
    founder: w.playerId, season: w.season, potential: 65 }
  expect(graduateStatus(w, g)).toContain('仅保留')
  w.retiredPlayers![g.id] = { name: g.name, clubId: d.home, season: w.season, history: [], finalGoals: 0 }
  expect(graduateStatus(w, g)).toContain('退役')
  d.counts.pitch = d.counts.school = 1
  d.founder = w.playerId
  d.spent = 750000
  d.recent = [
    { id: 'pitch', season: w.season - 1, week: 1, description: '球场' },
    { id: 'school', season: w.season - 1, week: 2, description: '学校' },
  ]
  d.graduates.push(g)
  expect(validFoundation(w)).toBe(true)
  d.graduates.push({ ...g })
  expect(validFoundation(w)).toBe(false)
  d.graduates[1].id += '0'
  expect(validFoundation(w)).toBe(false)
  d.graduates.pop()
  d.recent[1].id = 'pitch'
  expect(validFoundation(w)).toBe(false)
  d.recent[1].season--
  expect(validFoundation(w)).toBe(false)
})
