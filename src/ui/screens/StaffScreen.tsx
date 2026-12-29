import { ActionLinks } from '../components/ActionLinks'
import { buildStaffPool, staffFactors, staffWeeklyTotal } from '../../domain'
import { formatDayLabel, formatMoney } from '../../lib'
import { useGameStore } from '../../store'
import { PageHeader } from '../components/PageHeader'
import { CandidateSection, RosterSection } from './staff/StaffSections'

export function StaffScreen() {
  const world = useGameStore((state) => state.world)
  const hireTeamMember = useGameStore((state) => state.hireTeamMember)
  const releaseTeamMember = useGameStore((state) => state.releaseTeamMember)

  if (!world) return null

  const roster = world.staff

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[760px]">
      <PageHeader
        eyebrow={formatDayLabel(world.season, world.week, world.day)}
        title="个人团队"
        subtitle={`可用余额 ${formatMoney(world.finance.balance)} · 团队每周 ${formatMoney(
          staffWeeklyTotal(roster),
        )}`}
      />

      <ActionLinks items={{ 资金运用: '/finance', 教练评估: '/office' }} />
      <RosterSection
        roster={roster}
        factors={staffFactors(roster)}
        onRelease={(staffId) => void releaseTeamMember(staffId)}
      />

      <p className="mb-3 text-xs leading-relaxed text-muted">
        原价签约有 12 周保底，期满后按周雇用，换季水平下降 2 点。每合作 8 周可用一次专属服务，不累积。
        也可提出九折周薪，成交机会 50%，拒绝后这位候选人暂停洽谈 14 天。
      </p>
      <CandidateSection
        pool={buildStaffPool(world.seed, world.season)}
        roster={roster}
        balance={world.finance.balance}
        onHire={(candidateId) => void hireTeamMember(candidateId)}
      />
    </div>
  )
}
