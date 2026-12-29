import { ActionLinks } from '../components/ActionLinks'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '../../store'
import { displayName } from '../../domain'
import { formatDayLabel, formatMoneyShort, formatSeasonLabel } from '../../lib'
import { useSavePicker } from '../components/ImportDecision'
import { PageHeader } from '../components/PageHeader'
import { MorePrimaryColumn } from './more/MorePrimaryColumn'
import { MoreSecondaryColumn } from './more/MoreSecondaryColumn'

export function MoreScreen() {
  const navigate = useNavigate()
  const world = useGameStore((state) => state.world)
  const { chooseFile, picker } = useSavePicker()
  if (!world) return null

  const user = world.players[world.playerId]

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[960px] lg:max-w-none">
      <PageHeader
        eyebrow={formatSeasonLabel(world.season)}
        title="更多"
        subtitle={`${displayName(user)} · ${formatDayLabel(world.season, world.week, world.day)}`}
        right={<span className="chip">{formatMoneyShort(world.finance.balance)}</span>}
      />

      <ActionLinks items={{ 荣誉室: '/profile?museum', 人物往来: '/office?focus=people', 存档管理: '/settings?focus=saves' }} />
      <div data-testid="more-grid" className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
        <div className="min-w-0">
          <MorePrimaryColumn world={world} />
        </div>
        <div className="min-w-0">
          <MoreSecondaryColumn world={world} onImport={chooseFile} />
        </div>
      </div>

      <button type="button" className="btn-secondary w-full lg:mt-6" onClick={() => navigate('/')}>
        返回标题
      </button>

      {picker}
    </div>
  )
}
