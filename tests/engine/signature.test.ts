import { expect, it } from 'vitest'
import { careerAction, playDay } from '../../src/engine'
import { signaturePupils } from '../../src/domain'
import { importWorld, exportWorld } from '../../src/db'
import { optionsFor } from '../../src/engine/data/keyMomentOptions'
import { resolveKeyMoment } from '../../src/engine/keyMoments'
import { playToKeyMoments, readyWorld } from '../fixtures/matchday'

const design = { type: 'designSignature', name: '星河倒挂', first: 'mv_rainbow', second: 'mv_chip_over_keeper' } as const

function setup() {
  const w = readyWorld(42)
  const player = w.players[w.playerId]
  player.age = 27
  player.moves = [design.first, design.second].map(moveId => ({ moveId, level: 1, progress: 0 }))
  return { w, player }
}

it('拒绝未学、重复、非法、直播和二次创建，招牌只加一次且尊重概率上限', () => {
  const { w, player } = setup()
  for (const patch of [{ first: 'fake' }, { second: design.first }, { name: '!!' }]) {
    expect(careerAction(w, { ...design, ...patch })).toBeNull()
  }
  expect(careerAction(w, design)).toBeTruthy()
  expect(careerAction(w, design)).toBeNull()
  const signature = w.office!.signature!.design!
  player.attributes.dribbling = player.attributes.technique = 42
  const ctx = { player, isHome: true }
  const option = (active: boolean) => optionsFor('oneOnOne', { ...ctx, signature: active ? signature : undefined })
    .find(o => o.id === 'round')!
  expect(option(true).successChance - option(false).successChance).toBeCloseTo(0.01)
  expect(option(true).successBasisZh).toContain(design.name)
  expect(option(true).signature).toBe(true)
  const chip = optionsFor('bigChance', { ...ctx, signature }).find(o => o.id === 'chip')!
  expect(chip.successBasisZh!.split(design.name)).toHaveLength(2)
  player.attributes.dribbling = player.attributes.technique = 99
  expect(option(true).successChance).toBe(0.66)
  const live = playToKeyMoments().world
  live.players[live.playerId].moves = player.moves
  expect(careerAction(live, design)).toBeNull()
})

it('首秀失败、首次破门分别记录，重放不重复，跨季保留师徒事实和真实招式', () => {
  const { w, player } = setup()
  careerAction(w, design)
  const d = w.office!.signature!.design!
  const pupil = w.players[w.clubs[w.clubId].squadIds.find(id => id !== w.playerId)!]
  Object.assign(pupil, { age: 19, position: 'ST', moves: [] })
  const teach = { type: 'teachSignature', id: pupil.id } as const
  expect(careerAction(w, teach)).toBeNull()
  for (let i = 0; i < 14 && !w.pendingDayPlan; i++) playDay(w, { autoResolve: false })
  const report = w.lastMatch!
  const options = optionsFor('oneOnOne', { player, isHome: true, signature: d })
  const turns = report.keyMoments!.slice(0, 2)
  report.keyMoments = turns
  for (const [i, m] of turns.entries()) {
    Object.assign(m, { kind: 'oneOnOne', options, roll: i ? 0 : 0.99, sequence: undefined })
    report.currentMinute = m.minute
    expect(resolveKeyMoment(w, m.id, 'round', { advance: false })).toBeTruthy()
    expect(resolveKeyMoment(w, m.id, 'round', { advance: false })).toBeNull()
  }
  expect(d).toMatchObject({ uses: 2, successes: 1, goals: 1, debut: { success: false }, breakthrough: { goal: true } })
  playDay(w, { autoResolve: true })
  expect(signaturePupils(w)).toContain(pupil)
  expect(careerAction(w, { ...teach, id: w.playerId })).toBeNull()
  expect(careerAction(w, teach)).toBeTruthy()
  expect(careerAction(w, teach)).toBeNull()
  expect(pupil.moves?.map(m => m.moveId)).toEqual([design.first, design.second])
  w.season++
  expect(signaturePupils(w)).not.toContain(pupil)
  expect(importWorld(exportWorld(w)).office!.signature!.design).toEqual(d)
})

it('真实赛程开球即锁定招牌，存取直播不改概率，自动比赛也保留使用记录', () => {
  const { w, player } = setup()
  const first = 'mv_toe_poke'
  const second = 'mv_one_touch_out'
  player.moves = [first, second].map(moveId => ({ moveId, level: 1, progress: 0 }))
  expect(careerAction(w, { ...design, first, second })).toBeTruthy()
  let checked = false
  for (let day = 0; day < 84; day++) {
    if (!playDay(w, { autoResolve: false }).live) continue
    const options = w.lastMatch!.keyMoments!.flatMap(m => m.options).filter(o => o.signature)
    if (options.length && !checked) {
      const copy = importWorld(exportWorld(w))
      expect(copy.lastMatch!.keyMoments).toEqual(w.lastMatch!.keyMoments)
      expect(options[0].successBasisZh).toContain(design.name)
      checked = true
    }
    playDay(w, { autoResolve: true })
  }
  expect(checked).toBe(true)
  expect(w.office!.signature!.design!.uses).toBeGreaterThan(0)
})
