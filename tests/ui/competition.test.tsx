import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { TournamentRecord } from '../../src/ui/components/InternationalOffice'
import { CupResult } from '../../src/ui/components/CupResult'
import { FixtureListCard } from '../../src/ui/screens/schedule/FixtureListCard'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('赛程和晋级记录明确显示中立场、两回合与总比分', () => {
  const w = readyWorld()
  const [home, away] = Object.values(w.clubs)
  const f = { ...Object.values(w.fixtures)[0], competitionId: 'cup:ENG', round: 6,
    homeId: home.id, awayId: away.id, neutral: true }
  w.international!.playoffs = [{ home: home.id, away: away.id, week: 38, a: 3, b: 1,
    winner: home.id, legs: [[1, 1], [2, 0]] }]
  render(<><FixtureListCard world={w} club={home} fixtures={[f]} />
    <CupResult world={w} fixture={f} /><TournamentRecord world={w} /></>)
  expect(screen.getByText('中立')).toBeInTheDocument()
  expect(screen.getAllByText(/国内杯 · 决赛 · 中立场/)).toHaveLength(2)
  expect(screen.getByText(/首回合 1–1 · 次回合 2–0 · 总比分 3–1/)).toBeInTheDocument()
})
it('职业中心公开洲际杯阶段奖金与中立场消耗', () => {
  render(<TournamentRecord world={readyWorld()} />)
  expect(screen.getByText(/小组赛每胜/)).toHaveTextContent('夺冠 £30,000')
  expect(screen.getByText(/客场和中立场额外消耗/)).toBeInTheDocument()
})
