import { expect, it } from 'vitest'
import { selectLineup } from '../../src/domain'
import { createRng } from '../../src/lib'
import { advanceInjuries } from '../../src/engine/training'
import { pickScorer, pickAssister } from '../../src/engine/matchGoals'
import { rotations } from '../../src/engine/rotations'
import { playToKeyMoments, readyWorld } from '../fixtures/matchday'

it('直播进球与助攻不能落在未出场的球员名下', () => {
  const { world, report } = playToKeyMoments(42)
  const club = world.clubs[report.homeId]
  const ids = new Set(report.lineups!.home.map(p => p.id))
  const rng = createRng(42, 'active')
  for (let minute = 1; minute <= 90; minute++) {
    const ctx = { club, world, minute, rng, userClubId: world.clubId, userEntryMinute: 0, userPlayed: true }
    const scorer = pickScorer(ctx)
    const passer = pickAssister(ctx, scorer)
    expect(ids.has(scorer.id)).toBe(true)
    if (passer) expect(ids.has(passer.id)).toBe(true)
  }
})

it('非玩家伤停时不入选，逐日恢复时不触发主角伤愈提醒', () => {
  const w = readyWorld()
  const club = w.clubs[w.clubId]
  const starter = selectLineup(club, w.players).find(p => !p.isUser)!
  starter.injury = { kind: '扭伤', severity: 1, daysLeft: 2 }
  expect(selectLineup(club, w.players)).not.toContain(starter)
  expect(advanceInjuries(w)).toBe(false)
  expect(starter.injury?.daysLeft).toBe(1)
  expect(advanceInjuries(w)).toBe(false)
  expect(starter.injury).toBeNull()
  expect(selectLineup(club, w.players)).toContain(starter)
})

it('非玩家伤退后由替补补足分钟，直播留下伤退时刻', () => {
  const { world: w, report } = playToKeyMoments(42)
  const club = w.clubs[report.homeId]
  const lineup = report.lineups!.home.map(p => w.players[p.id])
  for (let i = 0; i < 100; i++) {
    w.seed = i
    const shifts = rotations(w, club, lineup, createRng(i, 'sub'), report)
    const hurt = shifts.find(s => s.player.injury)
    if (!hurt) continue
    expect(hurt.to).toBeLessThan(90)
    expect(shifts.some(s => s.from === hurt.to)).toBe(true)
    expect(report.events.some(e => e.type === 'injury' && e.minute === hurt.to)).toBe(true)
    return
  }
  throw Error('百场没有出现伤退')
})
