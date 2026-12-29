import { describe, expect, it } from 'vitest'
import { matchImpact, type MatchReport, type MatchGoal } from '../../src/domain'

function game(...items: string[]) {
  const goals = items.map((item, i): MatchGoal => ({
    side: item.startsWith('H') ? 'home' : 'away', minute: 15 + i * 10, scorerId: 's', scorerName: '球员',
    isUser: item.endsWith('g'), isUserAssist: item.endsWith('a'),
  }))
  const homeGoals = goals.filter(g => g.side === 'home').length
  return { goals, homeGoals, awayGoals: goals.length - homeGoals, status: 'final', userPlayed: true } as MatchReport
}

describe('由进球表还原关键贡献', () => {
  it('还原客队扳平一刻的主客比分，后来的进球不改写这次贡献', () => {
    expect(matchImpact(game('H', 'Ag', 'H'))).toMatchObject({ minute: 25, score: '1–1', label: '扳平比分', kind: 'goal', side: 'away' })
  })
  it('曾被追平不算制胜，终场后可识别制胜助攻', () => {
    expect(matchImpact(game('Hg', 'A', 'H'))?.label).toBe('打破僵局')
    expect(matchImpact(game('H', 'A', 'Ha', 'H'))).toMatchObject({ label: '助攻制胜', kind: 'assist', score: '2–1' })
  })
  it('领先未终场不预告制胜，完场聚焦反超而非锦上添花', () => {
    const report = game('A', 'H', 'Hg', 'Hg')
    expect(matchImpact({ ...report, status: 'live' })?.label).toBe('反超比分')
    expect(matchImpact(report)).toMatchObject({ label: '打入制胜球', minute: 35 })
  })
  it('区分再次领先、扩大优势、缩小分差', () => {
    expect(matchImpact(game('H','A','Hg','A'))?.label).toBe('再度领先')
    expect(matchImpact(game('A','Ag'))?.label).toBe('扩大优势')
    expect(matchImpact(game('H','H','Ag'))?.label).toBe('缩小分差')
  })
  it('仅取结构化有效进球，残缺、未上场和旁观场次都不编造', () => {
    const incomplete = game('Hg')
    incomplete.goals[0].minute = NaN
    expect(matchImpact(incomplete)).toBeUndefined()
    expect(matchImpact({ ...game('A','H'), userPlayed: false })).toBeUndefined()
    expect(matchImpact({ ...game('Ag'), homeGoals: 1 })).toBeUndefined()
    expect(matchImpact(game('H','A'))).toBeUndefined()
  })
})
