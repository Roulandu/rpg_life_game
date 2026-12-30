import type { WorldState } from '../../../domain'
import type { DashboardData } from './dashboardData'
import { MiniLeagueTable } from './MiniLeagueTable'
import { NewsFeed } from './NewsFeed'
import { PlayerFormCard } from './PlayerFormCard'

export function DashboardSideColumn({ world, data }: { world: WorldState; data: DashboardData }) {
  return (
    <div data-testid="dashboard-side" className="min-w-0">
      <PlayerFormCard user={data.user} />
      <details>
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">联赛排名与动态</summary>
        <MiniLeagueTable world={world} table={data.table} clubId={data.club.id} position={data.position} />
        <NewsFeed news={data.news} />
      </details>
    </div>
  )
}
