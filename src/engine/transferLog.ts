import type { CareerOffice, WorldState } from '../domain'
import { signingPayment } from './agentAdvice'

type Entry = NonNullable<CareerOffice['transfers']>[number]
type Kind = Entry['kind']
export type Proposal = {
  id: string
  clubId: string
  name?: string
  wage: number
  fee: number
  bonus: number
}

function keepHistory(log: Entry[]) {
  let talks = 0
  let deals = 0
  return log.filter(e => {
    if (['加薪', '拒绝', '撤回'].includes(e.kind)) return ++talks <= 40
    return ++deals <= 240
  })
}

export function recordDeal(w: WorldState, offer: Proposal, kind: Kind, previous?: number) {
  if (!w.office) return
  const from = w.clubs[w.clubId]
  const to = w.clubs[offer.clubId]?.nameZh ?? offer.name
  if (!to) return
  const log = w.office.transfers ?? []
  const bonus = kind === '签约' || kind === '免签报到' ? offer.bonus : 0
  const fee = kind === '签约' ? offer.fee : 0
  const closing = w.week > w.totalWeeks
  const entry: Entry = {
    thread: offer.id, kind, fromId: from.id, from: from.nameZh, toId: offer.clubId, to,
    season: w.season, week: Math.min(w.week, w.totalWeeks), day: closing ? 7 : w.day,
    fee, bonus, commission: signingPayment(bonus).commission, wage: offer.wage,
  }
  if (previous !== undefined) entry.previous = previous
  w.office.transfers = keepHistory([entry, ...log])
}

export function recordRenewal(w: WorldState) {
  const wage = w.players[w.playerId].contract.wageWeekly
  const id = ['renew', w.season, w.clubId].join(':')
  recordDeal(w, { id, clubId: w.clubId, wage, fee: 0, bonus: 0 }, '续约')
}

export function recordReturn(w: WorldState, parent: string) {
  const loan = w.office?.transfers?.find(t => t.kind === '租借' && t.toId === w.clubId && t.season === w.season)
  const id = loan?.thread ?? ['return', w.season, parent].join(':')
  const wage = w.players[w.playerId].contract.wageWeekly
  recordDeal(w, { id, clubId: parent, wage, fee: 0, bonus: 0 }, '归队')
}