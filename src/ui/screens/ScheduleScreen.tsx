import { ActionLinks } from '../components/ActionLinks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useGameStore } from '../../store'
import { computeLeagueTable } from '../../domain'
import { selectClubFixtures } from '../../store'
import { formatSeasonLabel } from '../../lib'
import { NationalCalendar } from '../components/NationalRecord'
import { PageHeader } from '../components/PageHeader'
import { FixtureListCard } from './schedule/FixtureListCard'
import { LeagueTableCard } from './schedule/LeagueTableCard'
import clsx from 'clsx'

function BackHome() {
  const navigate = useNavigate()
  return <button type="button" className="btn-ghost px-2" aria-label="返回主页" onClick={() => navigate('/game')}>
    <ArrowLeft size={17} />
  </button>
}

export function ScheduleScreen() {
  const world = useGameStore((state) => state.world)
  const [query, setQuery] = useSearchParams()
  const tab = query.get('tab') === 'table' ? 'table' : 'fixtures'
  const setTab = (next: string) => setQuery({ tab: next }, { replace: true })
  if (!world) return null
  const club = world.clubs[world.clubId]
  const league = world.leagues[club.leagueId]
  const fixtures = selectClubFixtures(world)
  const table = computeLeagueTable(world, league.id)
  const userPosition = table.findIndex((row) => row.clubId === club.id) + 1

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[960px] lg:max-w-none">
      <PageHeader
        eyebrow={formatSeasonLabel(world.season)}
        title="赛程与联赛"
        subtitle={`${league.nameZh} · ${club.nameZh}`}
        right={<BackHome />}
      />

      <ActionLinks items={{ 最近比赛: '/match', 各国联赛: '/office?focus=rank', 国家队赛事: '/office?focus=national' }} />
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-line bg-card-2 p-1 lg:hidden">
        <button
          type="button"
          className={clsx(
            'min-h-11 rounded-lg text-xs font-medium transition',
            tab === 'fixtures' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-text',
          )}
          onClick={() => setTab('fixtures')}
        >
          赛程
        </button>
        <button
          type="button"
          className={clsx(
            'min-h-11 rounded-lg text-xs font-medium transition',
            tab === 'table' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-text',
          )}
          onClick={() => setTab('table')}
        >
          积分榜
        </button>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div
          data-testid="schedule-fixtures"
          className={clsx(tab === 'fixtures' ? '' : 'hidden', 'lg:block')}
        >
          <NationalCalendar world={world} />
          <FixtureListCard world={world} club={club} fixtures={fixtures} />
        </div>
        <div data-testid="schedule-table" className={clsx(tab === 'table' ? '' : 'hidden', 'lg:block')}>
          <LeagueTableCard world={world} league={league} table={table} clubId={club.id} userPosition={userPosition} />
        </div>
      </div>
    </div>
  )
}
