import { expect, it } from 'vitest'
import { celebrationOptions } from '../../src/domain'
import { startWeek } from '../../src/engine/turn'
import { PLAN, readyWorld } from '../fixtures/matchday'

it('只有实际离开的俱乐部可获致敬，收到、拒绝、预签不算效力', () => {
  const w = startWeek(readyWorld(1), PLAN).world
  const m = w.lastMatch!
  const id = m.awayId
  const record = { thread: 'a', fromId: id, toId: w.clubId, from: m.awayName, to: m.homeName,
    season: w.season, week: 1, day: 1, wage: 300, fee: 0, bonus: 0, commission: 0 }
  for (const kind of ['拒绝', '预签', '撤回'] as const) {
    w.office!.transfers = [{ ...record, kind }]
    expect(celebrationOptions(w, m)).toEqual(['passion', 'quiet'])
  }
  for (const kind of ['签约', '租借', '归队', '免签报到'] as const) {
    w.office!.transfers = [{ ...record, kind }]
    expect(celebrationOptions(w, m)).toContain('respect')
  }
})
