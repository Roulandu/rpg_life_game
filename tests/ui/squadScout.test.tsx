import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { InternationalOffers, TournamentRecord } from '../../src/ui/components/InternationalOffice'
import { WorldTables } from '../../src/ui/components/WorldTables'
import { playDay } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('世界榜点开一队查看同位置球员，换国后清除旧名单', () => {
  const world = readyWorld(1)
  render(<WorldTables world={world} />)
  fireEvent.change(screen.getByLabelText('查看联赛国家'), { target: { value: 'ESP' } })
  expect(screen.queryByText(/同位置竞争/)).toBeNull()
  fireEvent.click(screen.getAllByRole('button', { name: /^考察 / })[0])
  expect(screen.getByText(/同位置竞争/)).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('查看联赛国家'), { target: { value: 'KOR' } })
  expect(screen.queryByText(/同位置竞争/)).toBeNull()
})

it('从报价和洲际分组查看阵容，可独立收起', () => {
  const world = readyWorld(1)
  playDay(world, { autoResolve: true })
  render(<><InternationalOffers world={world} /><TournamentRecord world={world} /></>)
  fireEvent.click(screen.getAllByRole('button', { name: /^考察 / })[0])
  expect(screen.getByText(/同位置竞争/)).toBeInTheDocument()
  fireEvent.click(screen.getByText('收起名单'))
  const draw = within(screen.getByText('查看分组和淘汰赛').parentElement!)
  fireEvent.click(draw.getAllByText(/^考察 /)[0])
  expect(draw.getByText(/同位置竞争/)).toBeInTheDocument()
})