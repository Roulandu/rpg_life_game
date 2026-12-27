import { expect, it } from 'vitest'
import { ballGoals, museumItems } from '../../src/domain'
import { advanceWeek } from '../../src/engine/turn'
import { readyWorld, PLAN } from '../fixtures/matchday'

it('客场从己方视角还原进球比分和点球选择，助攻不算自己的第四球', () => {
  const w = advanceWeek(readyWorld(93), PLAN).world
  const ball = w.office!.matchBalls![0]
  expect(ball.goals.map(g => [g.minute, g.scored, g.conceded])).toEqual([[47, 2, 2], [63, 3, 2], [64, 4, 2]])
  expect(ball.goals[0].play).toContain('在禁区内起脚')
  expect(ball.goals[0].assist).toBe('雨果·奥特加')
  expect(ball.goals[2].play).toContain('推射死角')
  const item = museumItems(w).find(i => i.kind === 'ball')!
  expect(item.detail).toContain('5–2')
  expect(item.ball).toEqual(ball)
  expect(item.id).toBe('ball:' + ball.game.id)
})

it('缺失关键选择或同一分钟有多个射门时不猜测动作，倒序的进球表仍按时间回看', () => {
  const w = advanceWeek(readyWorld(93), PLAN).world
  const m = w.lastMatch!
  delete m.keyMoments
  m.goals.reverse()
  m.events.push(m.events.find(e => e.minute === 47 && e.type === 'shot')!)
  const goals = ballGoals(m, w.playerId, w.clubId)
  expect(goals[0]).toMatchObject({ minute: 47, play: '射门得分' })
  expect(goals[2]).toMatchObject({ minute: 64, play: '关键回合进球' })
  expect(m.goals[0].minute).toBe(75)
})
