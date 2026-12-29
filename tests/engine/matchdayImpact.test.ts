import { expect, it } from 'vitest'
import type { MatchReport } from '../../src/domain'
import { buildMediaReaction } from '../../src/engine/keyMomentNarrative'

it('回归: 6.5 分的替补扳平球不能被媒体忽略', () => {
  const report = { status: 'final', homeGoals: 1, awayGoals: 1, userPlayed: true, userRating: 6.5,
    goals: [{ side: 'home', minute: 75 }, { side: 'away', minute: 84, isUser: true }],
  } as MatchReport
  const text = buildMediaReaction(report, '江川', 2, 3, false)
  expect(text).toContain('84')
  expect(text).toContain('扳平比分')
  expect(text).toContain('双方最终战平')
  expect(text).not.toContain('还没有真正决定比赛')
})
