import { ActionLinks } from '../components/ActionLinks'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useGameStore } from '../../store'
import { NationalRecord } from '../components/NationalRecord'
import { CompetitionCard } from './OfficeScreen'
import { RivalCard } from './profile/RivalCard'
import { Heritage } from './profile/Heritage'
import { Farewell } from './profile/Farewell'
import { LegendWall } from './profile/LegendWall'
import { LegacyTitles } from '../components/LegacyTitles'
import { ChallengeCard } from '../components/Challenge'
import { Museum } from './profile/Museum'
import { Nicknames } from './profile/Nicknames'
import { BehaviorCard } from './profile/BehaviorCard'
import { CareerHistory } from './profile/CareerHistory'
import { ProfileFinance } from './profile/ProfileFinance'
import { ProfileGrowth } from './profile/ProfileGrowth'
import { ProfileOverview } from './profile/ProfileOverview'
import { ProfileSeason } from './profile/ProfileSeason'

export function ProfileScreen() {
  const navigate = useNavigate()
  const world = useGameStore((state) => state.world)
  if (!world) return null

  const user = world.players[world.playerId]
  const club = world.clubs[world.clubId]

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[960px] lg:max-w-none">
      <button type="button" className="btn-ghost -ml-2 mb-3 px-2" onClick={() => navigate('/game')}>
        <ArrowLeft size={16} /> 回到主页
      </button>

      <ActionLinks items={{ 属性投资: '/profile?focus=invest', 绝技修炼: '/moves',
        ...(!world.retired && !world.pendingDayPlan && world.lastMatch?.status !== 'live' ? { 周训练: '/game?plan=1' } : {}),
        生涯履历: '/timeline' }} />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
        <div className="min-w-0">
          <ProfileOverview user={user} clubName={club.nameZh} />
          <div data-focus="invest" tabIndex={-1}><ProfileGrowth world={world} user={user} /></div>
          <LegacyTitles world={world} />
          <LegendWall />
          <Farewell />
          <Heritage />
          <ChallengeCard world={world} />
          <div data-focus="museum" tabIndex={-1}><Museum world={world} /></div>
          <Nicknames world={world} />
          <BehaviorCard data={world.office?.behavior} />
          <RivalCard world={world} />
        </div>
        <div className="min-w-0">
          <div data-focus="coach" tabIndex={-1}><CompetitionCard world={world} /></div>
          <button className="btn-secondary mb-3 min-h-11 w-full" onClick={() => navigate('/office')}>职业中心 · 转会与场外生活</button>
          <ProfileFinance world={world} user={user} />
          <ProfileSeason world={world} user={user} />
          <NationalRecord world={world} />
        </div>
      </div>

      <CareerHistory user={user} />
    </div>
  )
}
