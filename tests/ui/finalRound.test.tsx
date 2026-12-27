import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { LiveMatchStage } from '../../src/ui/screens/matchday/LiveMatchStage'
import { IDLE_PLAYBACK } from '../../src/store'
import { lastRound } from '../fixtures/finalRound'
import { renderWithRouter } from './renderScreen'

it('在末轮直播内展开其他场地、完整积分榜和射手榜', () => {
  const { w, report } = lastRound()
  report.currentMinute = 80
  const noop = () => undefined
  renderWithRouter(<LiveMatchStage world={w} club={w.clubs[w.clubId]} match={report} playback={IDLE_PLAYBACK}
    acting={false} onPause={noop} onResume={noop} onJump={noop} onSpeed={noop} onFinish={noop} />)
  const toggle = screen.getByRole('button', { name: /末轮实时榜/ })
  fireEvent.click(toggle)
  expect(screen.getByRole('table', { name: '即时积分榜' }).querySelectorAll('tbody tr')).toHaveLength(20)
  expect(screen.getByRole('heading', { name: '其他场地' })).toBeVisible()
  expect(screen.getByRole('heading', { name: '射手榜' })).toBeVisible()
  expect(screen.getAllByText('升级附加赛').length).toBeGreaterThan(0)
  fireEvent.click(toggle)
  expect(screen.queryByRole('table', { name: '即时积分榜' })).toBeNull()
})
