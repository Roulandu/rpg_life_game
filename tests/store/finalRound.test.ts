import { expect, it } from 'vitest'
import { liveStandings } from '../../src/store'
import { lastRound } from '../fixtures/finalRound'

it('直播选择器只读当前分钟，可从末轮即时回到无比赛状态', () => {
  const { w, report } = lastRound()
  report.currentMinute = 27
  expect(liveStandings(w)?.minute).toBe(27)
  w.lastMatch = null
  expect(liveStandings(w)).toBeNull()
})
