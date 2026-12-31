import { NextLesson } from './NextLesson'
import { CareerStory } from '../story/CareerStory'
import type { WorldState } from '../../../domain'
import { AdvanceAction } from './AdvanceAction'
import type { DashboardData } from './dashboardData'
import { LastMatchCard } from './LastMatchCard'
import { NextMatchPanel } from './NextMatchPanel'
import { TodaySection } from './TodaySection'
import { WeekStatusBanner } from './WeekStatusBanner'
import { daysUntilNextFixture } from '../../gameHelpers'

interface MainColumnProps {
  world: WorldState
  data: DashboardData
  busy: boolean
  aiBusy: boolean
  aiError: string | null
  aiStreamText: string | null
  onFastForward: () => void
  onAdvanceDay: () => void
  onPlan: () => void
  onDismissError: () => void
  onContinueNarrative: () => void
  onCancelAi: () => void
}

/** 主页主列：行动 → 今天 → 下一场 → 回顾。 */
export function DashboardMainColumn({
  world,
  data,
  busy,
  aiBusy,
  aiError,
  aiStreamText,
  onFastForward,
  onAdvanceDay,
  onPlan,
  onDismissError,
  onContinueNarrative,
  onCancelAi,
}: MainColumnProps) {
  return (
    <div data-testid="dashboard-main" className="min-w-0">
      <AdvanceAction
        world={world}
        eventCount={data.todayEvents.length}
        pendingMatch={data.pendingMatch}
        resolvedMoments={data.resolvedMoments}
        totalMoments={data.totalMoments}
        busy={busy}
        daysToMatch={daysUntilNextFixture(world)}
        onFastForward={onFastForward}
        onAdvanceDay={onAdvanceDay}
        onPlan={onPlan}
      />
      <NextLesson world={world} drillInAdvance />
      <CareerStory world={world} table={data.table} />
      <DailyAgenda world={world} busy={busy} data={data} />

      <NextMatchPanel
        world={world}
        club={data.club}
        next={data.next}
        opponent={data.opponent}
        isHome={data.isHome}
        opponentFormLabel={data.opponentFormLabel}
      />

      {data.last ? (
        <LastMatchCard
          last={data.last}
          pendingMatch={data.pendingMatch}
          resolvedMoments={data.resolvedMoments}
          totalMoments={data.totalMoments}
        />
      ) : null}

      <WeekStatusBanner
        pendingCount={data.pendingCount}
        aiBusy={aiBusy}
        aiError={aiError}
        narrative={world.aiNarrative ?? null}
        aiStreamText={aiStreamText}
        onDismiss={onDismissError}
        onContinue={onContinueNarrative}
        onCancelAi={onCancelAi}
      />
    </div>
  )
}

function DailyAgenda({ world, data, busy }: Pick<MainColumnProps, 'world' | 'data' | 'busy'>) {
  const agenda = <TodaySection world={world} events={data.todayEvents} busy={busy} />
  if (data.todayEvents.length || daysUntilNextFixture(world) === 0) return agenda
  return <details>
    <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted">今日训练与安排</summary>
    {agenda}
  </details>
}
