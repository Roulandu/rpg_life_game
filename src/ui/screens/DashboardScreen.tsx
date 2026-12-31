import { VideoRoom, inVideoRoom } from './dashboard/VideoRoom'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useGameStore } from '../../store'
import { WeekPlannerModal } from '../components/WeekPlannerModal'
import { DashboardFooter } from './dashboard/DashboardFooter'
import { ChallengeCard } from '../components/Challenge'
import { DashboardHeader } from './dashboard/DashboardHeader'
import { DashboardMainColumn } from './dashboard/DashboardMainColumn'
import { DashboardSideColumn } from './dashboard/DashboardSideColumn'
import { buildDashboardData } from './dashboard/dashboardData'
import { INBOX_CHAT_PATH } from './inbox/inboxTab'

export function DashboardScreen() {
  const navigate = useNavigate()
  const world = useGameStore((state) => state.world)
  const fastForwarding = useGameStore(state => state.fastForwarding)
  const busy = useGameStore((state) => state.busy)
  const advanceDay = useGameStore((state) => state.advanceDay)
  const advanceToNextEvent = useGameStore((state) => state.advanceToNextEvent)
  const aiBusy = useGameStore((state) => state.aiBusy)
  const aiError = useGameStore((state) => state.aiError)
  const aiStreamText = useGameStore((state) => state.aiStreamText)
  const clearAiError = useGameStore((state) => state.clearAiError)
  const cancelAi = useGameStore((state) => state.cancelAi)
  const [params, setParams] = useSearchParams()
  const [plannerOpen, setPlannerOpen] = useState(false)

  if (!world) return null
  if (inVideoRoom(world)) return <div className="page-pad"><VideoRoom world={world} /></div>
  const data = buildDashboardData(world)

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[720px] lg:max-w-none">
      {fastForwarding && (
        <button className="btn-ghost mb-3 min-h-11 w-full" onClick={() => useGameStore.getState().cancelFastForward()}>
          正在快进 · 取消
        </button>
      )}
      <DashboardHeader world={world} user={data.user} club={data.club} league={data.league} position={data.position} />


      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6">
        <DashboardMainColumn
          world={world}
          data={data}
          busy={busy}
          aiBusy={aiBusy}
          aiError={aiError}
          aiStreamText={aiStreamText}
          onFastForward={() => void advanceToNextEvent()}
          onAdvanceDay={() => void advanceDay()}
          onPlan={() => setPlannerOpen(true)}
          onDismissError={clearAiError}
          onContinueNarrative={() => navigate(INBOX_CHAT_PATH)}
          onCancelAi={() => cancelAi()}
        />

        <div className="min-w-0">
          <ChallengeCard world={world} />
          <DashboardSideColumn world={world} data={data} />
        </div>
      </div>

      <DashboardFooter balance={world.finance.balance} season={world.season} week={world.week} />

      <WeekPlannerModal
        open={(plannerOpen || params.get('plan') === '1') && !world.retired && !data.pendingMatch}
        world={world}
        onClose={() => {
          setPlannerOpen(false)
          if (params.has('plan')) setParams({}, { replace: true })
        }}
      />
    </div>
  )
}
