import { expect, it } from 'vitest'
import { signatureName, signatureMoves } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('仅已学动作可以组合，名称限制为 2–12 个文字或数字', () => {
  const w = readyWorld()
  const p = w.players[w.playerId]
  p.moves = ['mv_rainbow', 'mv_chip_over_keeper', 'fake'].map((moveId, i) => ({ moveId, level: i === 1 ? 0 : 1, progress: 0 }))
  expect(signatureMoves(p).map(m => m.id)).toEqual(['mv_rainbow'])
  for (const name of ['a', ' ', 'a'.repeat(13), '<img>', 'a\nb', '彩虹过人']) expect(signatureName(name)).toBe(false)
  expect(signatureName('回旋7号')).toBe(true)
})
