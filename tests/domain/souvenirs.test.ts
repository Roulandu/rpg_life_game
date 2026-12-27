import { expect, it } from 'vitest'
import { museumItems } from '../../src/domain'
import { careerAction } from '../../src/engine'
import { advanceWeek } from '../../src/engine/turn'
import { readyWorld, PLAN } from '../fixtures/matchday'

it('藏品按赛季和比赛编号区分，并保留当日球队、比分、球员与号码', () => {
  const w = advanceWeek(readyWorld(4), PLAN).world
  const { game, options } = w.office!.souvenirs!.offer!
  const rival = options[2]
  careerAction(w, { type: 'swapShirt', game: game.id, id: rival.id })
  const item = museumItems(w).find(i => i.kind === 'shirt')!
  expect(item.title).toContain(rival.name)
  expect(item.title).toContain(rival.number + ' 号')
  for (const text of [game.own, game.opponent, '2–2', '第 1 周', '联赛']) expect(item.detail).toContain(text)
  expect(item.id).toBe('shirt:' + game.id)
  expect(careerAction(w, { type: 'remember', id: item.id })).toBeTruthy()
})
