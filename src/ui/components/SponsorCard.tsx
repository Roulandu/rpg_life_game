import type { WorldState } from '../../domain'
import { formatMoney } from '../../lib'
import { sponsorOffer, useGameStore } from '../../store'
import { Card, SectionTitle } from './Card'

export function SponsorCard({ world }: { world: WorldState }) {
  const act = useGameStore(s => s.actOnCareer)
  const active = world.finance.sponsorships.find(d => d.endSeason >= world.season)
  const deal = active ?? sponsorOffer(world)
  return <Card className="mb-3 space-y-2 text-sm">
    <SectionTitle>{active ? '本季代言' : '经纪人推荐'}</SectionTitle>
    <p>{deal.name} · 每周 {formatMoney(deal.weekly)}</p>
    <p className="text-muted">品牌看重场上表现与球迷声望。签约后自动结算到赛季末。</p>
    {!active && <button className="btn-secondary min-h-11 w-full" onClick={() => void act({ type: 'sponsor' })}>签署代言</button>}
  </Card>
}
