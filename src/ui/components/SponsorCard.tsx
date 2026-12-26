import { Camera } from 'lucide-react'
import { sponsorRenewal, type WorldState } from '../../domain'
import { sponsorOffer, useGameStore } from '../../store'
import { Card } from './Card'

const button = 'btn-secondary min-h-11 px-3 text-xs'
const currency = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const money = (amount: number) => currency.format(amount / 100)

function Renewal({ world }: { world: WorldState }) {
  const act = useGameStore(s => s.actOnCareer)
  const terms = sponsorRenewal(world)
  if (!terms) return null
  const price = money(terms.nextWeekly)
  if (terms.renewed) return <p className="text-accent">已续签至 {world.season + 1} 赛季 · 下季每周 {price}</p>
  if (!terms.available) return <p className="text-muted">本季零违约并完成最后一期活动可续签，周费上调 10%，最高为基础价的 1.5 倍。</p>
  return <button className={button} type="button" onClick={() => void act({ type: 'renewSponsor' })}>
    续签代言 · 下季每周 {price}
  </button>
}

function Activities({ world }: { world: WorldState }) {
  const act = useGameStore(s => s.actOnCareer)
  const deal = world.office?.sponsor
  if (!deal) return <button type="button" className={button} onClick={() => void act({ type: 'sponsor' })}>签署代言</button>
  const fitness = world.players[world.playerId].fitness
  if (deal.fulfilled) return <p className="font-semibold text-accent">本期已履约</p>
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={fitness < 15}
        onClick={() => void act({ type: 'shoot' })}>参加拍摄</button>
      <button type="button" className={button} disabled={fitness < 10}
        onClick={() => void act({ type: 'brandVisit' })}>品牌见面会</button>
      {fitness < 15 && <p className="w-full text-warn">拍摄至少需要 15 点体能，见面会至少需要 10 点。</p>}
    </div>
  )
}

export function SponsorCard({ world }: { world: WorldState }) {
  const active = world.office?.sponsor
  const deal = active ?? sponsorOffer(world)
  const rep = world.players[world.playerId].reputation
  return (
    <Card className="mb-3 space-y-2 text-xs leading-relaxed">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Camera size={16} />{deal.name}</h3>
      <p>每周 {money(deal.weekly)} · 本季价格执行至季末</p>
      <p>商业曝光 · 媒体 {Math.round(rep.media)} · 球迷 {Math.round(rep.fanbase)}</p>
      <p className="text-muted">每四周任选一项，最后一期于季末截止。缺席扣一周代言费，累计两次解约。</p>
      <p>拍摄 · 体能 −8，媒体 +3，球迷 +1<br />见面会 · 体能 −5，媒体 +1，球迷 +3</p>
      {active && <p>第 {active.due} 周日截止 · 已违约 {active.misses} 次</p>}
      <Activities world={world} />
      {active && <Renewal world={world} />}
    </Card>
  )
}