import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { playDay } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { InboxScreen, ProfileScreen, ScheduleScreen } from '../../src/ui'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

it('收件箱征召、赛历与生涯档案使用同一场比赛', () => {
  const world = readyWorld(42)
  world.week = 6
  world.day = 3
  world.players[world.playerId].age = 18
  playDay(world, { autoResolve: true })
  useGameStore.setState({ world })
  const inbox = renderWithRouter(<InboxScreen />, { initialEntries: ['/inbox?tab=news'] })
  expect(screen.getByText(/中国 U19 征召/)).toBeInTheDocument()
  inbox.unmount()
  world.players[world.playerId].fitness = 34
  const schedule = renderWithRouter(<ScheduleScreen />)
  expect(screen.getByText(/体能不足 45，建议安排恢复训练/)).toBeInTheDocument()
  expect(screen.getByText(/第 6 周周三 · U19/)).toHaveTextContent(world.international!.matches[0].opponent)
  expect(screen.getByText(/第 12 周周三 · 待选拔/)).toBeInTheDocument()
  schedule.unmount()
  renderWithRouter(<ProfileScreen />)
  expect(screen.getByText('国家队档案 · 中国')).toBeInTheDocument()
  fireEvent.click(screen.getByText(/U19 人才池 · 23 人/))
  expect(screen.getByText(new RegExp(world.international!.pool!.players[0].nameZh))).toBeInTheDocument()
})