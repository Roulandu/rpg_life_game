import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { KeyMomentModal } from '../../src/ui/screens/matchday/KeyMomentModal'
import { MatchReview } from '../../src/ui/screens/matchday/MatchReview'
import { LiveMatchStage } from '../../src/ui/screens/matchday/LiveMatchStage'
import { LiveIdentity } from '../../src/ui/screens/matchday/MomentScore'
import { IDLE_PLAYBACK } from '../../src/store/livePlayback'
import { finalizedWorld, resolveFirstMoment, worldWithKeyMoments } from './matchdayWorld'

afterEach(cleanup)

it('终场后在原播放区提供完成入口，不用翻过统计与长直播', () => {
  const world = finalizedWorld(worldWithKeyMoments())
  const match = world.lastMatch!
  const finish = vi.fn()
  render(<LiveMatchStage world={world} match={match} club={world.clubs[world.clubId]}
    playback={{ ...IDLE_PLAYBACK, phase: 'ended' }} acting={false} onPause={vi.fn()} onResume={vi.fn()}
    onJump={vi.fn()} onSpeed={vi.fn()} onFinish={finish} />)
  const action = screen.getByRole('button', { name: '完成比赛' })
  expect(action.compareDocumentPosition(screen.getByTestId('live-feed')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(screen.queryByLabelText('播放速度')).toBeNull()
  fireEvent.click(action)
  expect(finish).toHaveBeenCalledOnce()
})

it('替补直播不提前透露上场安排，入场后展示实际时间', () => {
  const match = worldWithKeyMoments().lastMatch!
  Object.assign(match, { userPlayed: true, userStarted: false, currentMinute: 67, userMinutes: 22, events: [] })
  const { rerender, container } = render(<LiveIdentity match={match} />)
  expect(container).toBeEmptyDOMElement()
  rerender(<LiveIdentity match={{ ...match, currentMinute: 68 }} />)
  expect(container).toHaveTextContent('68′ 替补')
})

it('赛后按主客进球顺序切换当时比分和传射人物，完整直播默认收起', () => {
  const world = finalizedWorld(worldWithKeyMoments())
  const match = world.lastMatch!
  Object.assign(match, { homeGoals: 1, awayGoals: 1, goals: [
    { side: 'home', minute: 75, scorerName: '史密斯', assistName: '西蒙' },
    { side: 'away', minute: 84, scorerName: '江川', isUser: true },
  ] })
  render(<MatchReview world={world} club={world.clubs[world.clubId]} match={match} />)
  const recap = screen.getByLabelText('进球进程')
  expect(recap).toHaveTextContent('江川')
  fireEvent.click(within(recap).getByRole('button', { name: /75′/ }))
  expect(recap).toHaveTextContent('1–0')
  expect(recap).toHaveTextContent('史密斯')
  expect(recap).toHaveTextContent('西蒙')
  const log = screen.getByText('文字直播').closest('details')!
  expect(log.open).toBe(false)
  fireEvent.click(screen.getByText('文字直播'))
  expect(log.open).toBe(true)
})

function renderMoment(result = false) {
  const w = worldWithKeyMoments()
  const report = (result ? resolveFirstMoment(w) : w).lastMatch!
  report.homeGoals = 1
  report.awayGoals = 0
  const item = report.keyMoments![0]
  render(<KeyMomentModal match={report} playback={{ ...IDLE_PLAYBACK, fixtureId: report.fixtureId,
    phase: result ? 'result' : 'awaiting', resultMomentId: item.id }} acting={false}
    onChoose={vi.fn()} onSkip={vi.fn()} onContinue={vi.fn()} />)
  return { report, item }
}

it('回合弹窗固定局势和本人，默认简洁可展开数值依据', () => {
  const { report, item } = renderMoment()
  const bar = screen.getByLabelText('本回合局势')
  expect(bar).toHaveTextContent(report.homeName)
  expect(bar).toHaveTextContent('1 – 0')
  expect(bar).toHaveTextContent(report.awayName)
  expect(bar).toHaveTextContent(item.minute + '′')
  expect(bar).toHaveTextContent(report.userStarted ? '首发' : '替补')
  const toggle = screen.getByRole('button', { name: '展开计算依据' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getAllByText(/评分/)[0]).toBeVisible()
})

it('回合结束只展示本次影响，不并排展示成败两组数字', () => {
  const { item } = renderMoment(true)
  const effect = screen.getByLabelText('本回合影响')
  expect(effect).toHaveTextContent('评分')
  expect(effect).toHaveTextContent(item.outcome!.ratingDelta.toFixed(1))
  expect(within(screen.getByRole('dialog')).queryByText(/评分.*\//)).toBeNull()
  const roll = screen.getByText(/掷骰.*阈值/)
  expect(roll).not.toBeVisible()
  expect(screen.getByText(/成功率 \d+%/)).not.toBeVisible()
  expect(screen.getByRole('button', { name: '继续比赛' })).toBeVisible()
  fireEvent.click(screen.getByText('判定详情'))
  expect(roll).toBeVisible()
  expect(screen.getByText(/成功率 \d+%/)).toBeVisible()
})

it('回归: 联赛首秀替补扳平，首屏突出决定比分的分钟，未出场不虚构首秀', () => {
  const world = finalizedWorld(worldWithKeyMoments())
  const match = world.lastMatch!
  world.players[world.playerId].seasonStats.appearances = 1
  world.players[world.playerId].history = []
  Object.assign(match, { userStarted: false, userPlayed: true, userGoals: 1, userAssists: 0, userRating: 6.5,
    homeGoals: 1, awayGoals: 1, goals: [{ side: 'home', minute: 75 }, { side: 'away', minute: 84, isUser: true }] })
  const view = () => <MatchReview world={world} club={world.clubs[world.clubId]} match={match} />
  const { rerender } = render(view())
  const highlight = screen.getByLabelText('本场转折')
  expect(highlight).toHaveTextContent('联赛首秀')
  expect(highlight).toHaveTextContent('84′')
  expect(highlight).toHaveTextContent('扳平比分')
  expect(screen.queryByText(/稳定完成教练布置/)).toBeNull()
  match.userPlayed = false
  rerender(view())
  expect(screen.queryByLabelText('本场转折')).toBeNull()
  expect(screen.queryByText(/教练选择了其他球员/)).toBeNull()
})
