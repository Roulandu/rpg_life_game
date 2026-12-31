import { expect, it } from 'vitest'
import { createRng } from '../../src/lib'
import { generateKeyMoments } from '../../src/engine'
import { balancePlayer } from '../fixtures/movesBalanceReplay'
import { momentRatingDelta } from '../../src/engine/matchFinalize'
import { playToKeyMoments } from '../fixtures/matchday'

it('中卫前场争顶与后场防空分开，默认选项符合攻守方向', () => {
  const player = balancePlayer()
  player.position = 'CB'
  const shots = Array.from({length:25}, (_, n) => generateKeyMoments({player, minutes:90, rng:createRng(n), isHome:true})).flat()
    .filter(m=>m.kind==='headerDuel')
  expect(shots.some(m => m.titleZh.includes('本方禁区'))).toBe(true)
  expect(shots.some(m => m.titleZh.includes('对方禁区'))).toBe(true)
  for (const m of shots) {
    const attack = m.id.startsWith('km:air:attack:')
    expect(attack ? ['jump','flick','holdUp'] : ['block','clearHeader','holdUp']).toContain(m.defaultOptionId)
  }
})

it('进球和助攻已算基础贡献，普通进球不叠加整笔关键球奖励，非进球仍按实得', () => {
  const { report: r } = playToKeyMoments()
  const rows = [{goal:true,ratingDelta:.9},{assist:true,ratingDelta:.65},{ratingDelta:-.2}]
  rows.forEach((item, i) => {
    r.keyMoments![i].outcome = { optionId: 'test', success: i < 2, goal: false, assist: false, textZh: '',
      moraleDelta: 0, coachDelta: 0, ...item }
  })
  expect(momentRatingDelta(r)).toBeCloseTo(-.2)
})
