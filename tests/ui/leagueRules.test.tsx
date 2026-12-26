import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { generateWorld } from '../../src/world'
import { computeLeagueTable } from '../../src/domain'
import { TournamentRecord } from '../../src/ui/components/InternationalOffice'
import { LeagueTableCard } from '../../src/ui/screens/schedule/LeagueTableCard'
import { testOptions, TEST_NOW } from '../fixtures/career'

afterEach(cleanup)

function show(clubId: string) {
  const world = generateWorld(testOptions({ clubId }), TEST_NOW)
  const league = world.leagues[world.clubs[clubId].leagueId]
  const table = computeLeagueTable(world, league.id)
  render(<>
    <LeagueTableCard {...{ world, clubId, league, table }} userPosition={1} />
    <TournamentRecord world={world} />
  </>)
}

it('区分前二直升与第三至第六名的附加赛', () => {
  show('club:ENG:2:01')
  expect(screen.getAllByLabelText('直升区')).toHaveLength(2)
  expect(screen.getAllByLabelText('附加赛区')).toHaveLength(4)
  expect(screen.getByText(/前 2 名直升，第 3–6 名争夺最后一席/)).toBeTruthy()
})

it('没有附加赛的联赛只显示直升区', () => {
  show('club:BRA:2:01')
  expect(screen.getAllByLabelText('直升区')).toHaveLength(3)
  expect(screen.queryByLabelText('附加赛区')).toBeNull()
})

it('积分榜与职业中心同时展示本国洲际席位', () => {
  show('club:CHN:1:01')
  expect(screen.getAllByLabelText('洲际杯区')).toHaveLength(2)
  expect(screen.getAllByLabelText('降级区')).toHaveLength(2)
  expect(screen.getAllByText(/前 2 名.*国内杯冠军/)).toHaveLength(2)
})