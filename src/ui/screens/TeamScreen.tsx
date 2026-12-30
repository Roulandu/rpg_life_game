import { ActionLinks } from '../components/ActionLinks'
import { computeOverall } from '../../domain'
import { formatDayLabel } from '../../lib'
import { useGameStore } from '../../store'
import { PageHeader } from '../components/PageHeader'
import { CaptainCard } from './team/CaptainCard'
import { PositionTraining } from './team/PositionTraining'
import { CoachingPlan } from './team/CoachingPlan'
import { PartnerCard } from './team/PartnerCard'
import { CoachCard } from './team/CoachCard'
import { ShirtCard } from './team/ShirtCard'
import { SquadList } from './team/SquadList'

export function TeamScreen() {
  const world = useGameStore((state) => state.world)
  if (!world) return null

  const club = world.clubs[world.clubId]
  const squad = club.squadIds
    .map((id) => world.players[id])
    .sort((a, b) => computeOverall(b.position, b.attributes) - computeOverall(a.position, a.attributes))

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[760px]">
      <PageHeader
        eyebrow={formatDayLabel(world.season, world.week, world.day)}
        title="队伍"
        subtitle={club.nameZh}
      />

      <ActionLinks items={{ 赛程与积分: '/schedule', 球队名单: '/team?focus=squad', 合同转会: '/office?focus=contracts',
        人物关系: '/office?focus=people', 国家队: '/office?focus=national', 世界排名: '/office?focus=rank', 新闻: '/inbox?tab=news' }} />
      <CoachCard club={club} user={world.players[world.playerId]} />

      <CoachingPlan world={world} />
      <PositionTraining world={world} />
      <CaptainCard world={world} />
      <PartnerCard world={world} />
      <ShirtCard world={world} />
      <div data-focus="squad" tabIndex={-1}><SquadList numbers={world.office?.shirts?.byId} squad={squad} userId={world.playerId} /></div>
    </div>
  )
}
