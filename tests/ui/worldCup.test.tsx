import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { MatchReview } from '../../src/ui/screens/matchday/MatchReview'
import { cupWeeks } from '../../src/domain'
import { playDay } from '../../src/engine'
import { NationalRecord } from '../../src/ui/components/NationalRecord'
import { worldYear } from '../fixtures/saveV51'
import { renderWithRouter } from './renderScreen'

it('国家队档案可查小组积分、第三名晋级线和决赛结果', () => {
  const world = worldYear()
  world.week = 35
  world.day = 3
  playDay(world, { autoResolve: true })
  renderWithRouter(<NationalRecord world={world} />)
  fireEvent.click(screen.getByText(/2029 世界大赛/))
  expect(screen.getByText(/世界冠军 · /)).toBeVisible()
  expect(screen.getByText(/成绩最好的两个第三名/)).toBeVisible()
  expect(screen.getByText('A 组')).toBeVisible()
})

it('决赛回顾按玩家一侧在前展示中立场加时、点球与冠军', () => {
  const world = worldYear(28)
  for (const week of cupWeeks) {
    world.week = week
    world.day = 3
    world.players[world.playerId].fitness = 100
    playDay(world, { autoResolve: true })
  }
  renderWithRouter(<MatchReview world={world} match={world.lastMatch!} club={world.clubs[world.clubId]} />)
  expect(screen.getByText(/加时 0–0 · 点球 5–4 · 中国夺冠/)).toBeVisible()
  expect(screen.getByText(/世界大赛 · 中立场/)).toBeVisible()
})
