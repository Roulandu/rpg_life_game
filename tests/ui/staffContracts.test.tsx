import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { it, expect } from 'vitest'
import { useGameStore } from '../../src/store'
import { StaffScreen } from '../../src/ui'
import { PlayerStyleCard } from '../../src/ui/screens/team/PlayerStyleCard'
import { member, staffed } from '../fixtures/staff'

it('个人团队展示议价风险、按周合约、续约和专属服务，球员详情可查保障', () => {
  const world = staffed([{ ...member('trainer', 85), contractWeeks: 0, serviceWeeks: 12 }])
  world.finance.balance = 1000000
  useGameStore.setState({ world })
  const club = world.clubs[world.clubId]
  const ai = world.players[club.squadIds.find(id => id !== world.playerId)!]
  render(<MemoryRouter><StaffScreen /><PlayerStyleCard club={club} player={ai} /></MemoryRouter>)
  expect(screen.getByText(/拒绝后.*14 天/)).toBeVisible()
  expect(screen.getByRole('button', { name: /续聘 12 周/ })).toBeVisible()
  expect(screen.getByRole('button', { name: /私教加练/ })).toBeVisible()
  expect(screen.getByText(/球员保障/)).toBeVisible()
})