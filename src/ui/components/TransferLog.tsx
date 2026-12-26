import { Link } from 'react-router-dom'
import type { CareerOffice, WorldState } from '../../domain'
import { formatMoney } from '../../lib'
import { careerOffers, foreignOffers, useGameStore } from '../../store'
import { Card } from './Card'

type Entry = NonNullable<CareerOffice['transfers']>[number]
type Props = { world: WorldState }
type Quote = {
  id: string
  name: string
  wage: number
  expiresWeek: number
  canNegotiate: boolean
  abroad: boolean
  loan: boolean
  rounds: number
}

function current(world: WorldState): Quote[] {
  if (world.pendingDayPlan || world.lastMatch?.status === 'live') return []
  const local = careerOffers(world).map(o => ({ ...o, name: world.clubs[o.clubId].nameZh, abroad: false }))
  return [...local, ...foreignOffers(world).map(o => ({ ...o, abroad: true }))]
}

function QuoteLine({ bid }: { bid: Quote }) {
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const type = bid.abroad ? 'negotiateAbroad' : 'negotiate'
  return (
    <div className="flex flex-wrap items-center justify-between gap-1">
      <p>{bid.loan ? '租借' : '报价'} · 周薪 {formatMoney(bid.wage)} · 第 {bid.expiresWeek} 周截止</p>
      {bid.canNegotiate && <button className="btn-secondary min-h-11 px-3 text-xs" disabled={busy}
        onClick={() => void act({ type, id: bid.id })}>
        {bid.rounds ? '再谈一次 · 可能撤回' : '争取加薪'}
      </button>}
    </div>
  )
}

function RecordLine({ entry }: { entry: Entry }) {
  const e = entry
  return (
    <div className="my-2 text-xs leading-relaxed">
      <p className="text-muted">{e.season} · 第 {e.week} 周第 {e.day} 天 · {e.from} → {e.to}</p>
      <p>{e.kind} · 周薪 {e.previous && formatMoney(e.previous) + ' → '}{formatMoney(e.wage)}</p>
      {e.bonus > 0 && <p>转会费 {formatMoney(e.fee)} · 实际签字费 {formatMoney(e.bonus)} · 佣金 {formatMoney(e.commission)}</p>}
    </div>
  )
}

function threads(world: WorldState) {
  const groups = new Map<string, { name: string; quote?: Quote; entries: Entry[] }>()
  for (const quote of current(world)) groups.set(quote.id, { name: quote.name, quote, entries: [] })
  for (const e of world.office?.transfers ?? []) {
    const group = groups.get(e.thread) ?? { name: e.kind === '归队' ? e.from : e.to, entries: [] as Entry[] }
    group.entries.push(e)
    groups.set(e.thread, group)
  }
  return [...groups.entries()]
}

export function TransferInbox({ world }: Props) {
  const rows = threads(world)
  if (!rows.length) return null
  return (
    <Card className="mb-3 text-xs">
      <details>
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">
          转会谈判 · {rows.filter(([, t]) => t.quote).length} 份有效报价
        </summary>
        <Link to="/office" className="inline-flex min-h-11 items-center font-semibold text-accent">前往职业中心</Link>
        {rows.map(([id, group]) => (
          <div key={id} className="border-t border-line-soft py-2">
            <h3 className="mb-1 font-semibold">{group.name}</h3>
            {group.quote && <QuoteLine bid={group.quote} />}
            {group.entries.map((entry, i) => <RecordLine key={i} entry={entry} />)}
          </div>
        ))}
      </details>
    </Card>
  )
}

export function TransferHistory({ world }: Props) {
  const entries = world.office?.transfers?.filter(e => !['加薪', '撤回', '拒绝'].includes(e.kind))
  if (!entries?.length) return null
  return (
    <details className="mb-3 text-xs">
      <summary className="min-h-11 cursor-pointer py-3 font-semibold">我的交易历史 · {entries.length} 条</summary>
      {entries.map((entry, i) => <RecordLine key={i} entry={entry} />)}
    </details>
  )
}

export function ContractOwner({ world }: Props) {
  const deal = world.players[world.playerId].contract
  const club = world.clubs[deal.clubId] ?? world.loanHome?.clubs[deal.clubId]
  return (
    <p className="mt-2 text-xs text-muted">
      合同所属 · {club?.nameZh ?? '未记录'} · {deal.startSeason} 赛季起
      {Boolean(deal.signingBonus) && ' · 签字费 ' + formatMoney(deal.signingBonus!)}
    </p>
  )
}