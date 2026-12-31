import { autoResolveKeyMoments, finalizeMatchday } from '../../src/engine/keyMoments'
import { growthBefore, recordGrowth } from '../../src/engine/growthReport'
import { startUserMatch } from '../../src/engine/liveMatch'
import { expect, it } from 'vitest'
import { academyTrial, moveFitsPosition, playStyle, sequenceView } from '../../src/domain'
import { finishAcademy, firstLesson } from '../../src/engine'
import { generateWorld } from '../../src/world'
import { TEST_NOW, testOptions } from '../fixtures/career'

it.each(['GK', 'CB', 'CM', 'ST'] as const)('首训按位置授课且不可重复 %s', position => {
  const w = generateWorld(testOptions({ position }), TEST_NOW)
  const p = w.players[w.playerId]
  const move = firstLesson(p)
  expect(moveFitsPosition(move, position)).toBe(true)
  finishAcademy(w, w.office!.rival!)
  expect(playStyle(w)?.move).toBe(move.id)
  expect(() => finishAcademy(w, w.office!.rival!)).toThrow(/首训/)
  expect(p.moves?.find(m => m.moveId === move.id)?.level).toBe(1)
})

it('球探拒绝伪造的选择', () => {
  const m = academyTrial(0, 'burst', false)
  expect(sequenceView({ ...m, sequence: ['seq:1:shoot'] })).toBeNull()
})

it('豪门首秀有实战机会，绝技进入开球快照', () => {
  const w = generateWorld(testOptions({ clubId: 'club:ENG:1:01' }), TEST_NOW)
  finishAcademy(w, w.office!.rival!)
  const f = Object.values(w.fixtures).find(x => [x.awayId, x.homeId].includes(w.clubId))!
  const report = startUserMatch(w, f)
  expect(report.userPlayed).toBe(true)
  expect(report.keyMoments?.some(m => m.duel?.field?.style?.move === w.weekPlan.specialization)).toBe(true)
})

it('青训首秀只领一次首次投资经验，重放不追加', () => {
  const w = generateWorld(testOptions({ clubId: 'club:ENG:1:01' }), TEST_NOW)
  finishAcademy(w, w.office!.rival!)
  const f = Object.values(w.fixtures).find(x => [x.awayId, x.homeId].includes(w.clubId))!
  const p = w.players[w.playerId]
  const before = growthBefore(p)
  startUserMatch(w, f)
  autoResolveKeyMoments(w)
  const report = finalizeMatchday(w)!
  expect(report.status).toBe('final')
  expect(w.office!.growth!.last?.changes).toContain('青训首秀 · +6 经验')
  const exp = p.exp
  expect(exp).toBeGreaterThanOrEqual(6)
  recordGrowth(w, report, before)
  recordGrowth(w, { ...report, fixtureId: 'next' }, growthBefore(p))
  expect(p.exp).toBe(exp)
})
