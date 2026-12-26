import { clamp } from '../domain'
import type { WorldState } from '../domain'
import { settleCash } from './cash'
import { grantExp } from './growth'
import { adjustRoleTrust } from './relationships'
import { pushFinanceLedger } from './financeDaily'

function pay(w: WorldState, cost: number, label: string, category: 'staffContract' | 'activity' = 'activity'): void {
  settleCash(w.finance, -cost)
  pushFinanceLedger(w, 'expense', -cost, label, category)
}

export function activity(w: WorldState, camp: boolean): string | null {
  const p = w.players[w.playerId]
  const o = w.office!
  const key = w.season + ':' + w.week
  const cost = camp ? 30000 : 15000
  const fatigue = camp ? 12 : 4
  if (o.socialWeek === key || w.finance.balance < cost || p.fitness < fatigue || (camp && p.injury)) return null
  o.socialWeek = key
  p.fitness -= fatigue
  pay(w, cost, camp ? '专项训练营' : '社区公益日')
  if (camp) return '完成专项训练营，增加 ' + grantExp(w, 15, 'training') + ' 经验'
  p.reputation.fanbase = clamp(p.reputation.fanbase + 3, 0, 100)
  adjustRoleTrust(w, 'fan', 2, -1)
  return '社区公益日结束，球迷基础提升'
}

export function retain(w: WorldState, id: string): string | null {
  const member = w.staff.find(m => m.id === id)
  if (!member?.approached || w.finance.balance < member.weeklyCost) return null
  pay(w, member.weeklyCost, '员工留任奖金', 'staffContract')
  delete member.approached
  member.contractWeeks = 12
  return member.nameZh + ' 接受留任，续约 12 周'
}

function approaches(w: WorldState): void {
  const best = w.staff.filter(m => (m.serviceWeeks ?? 0) >= 8).sort((a, b) => b.quality - a.quality)[0]
  if (!best) return
  best.approached = true
  w.news.unshift({
    id: 'approach:' + w.season, season: w.season, week: w.week, day: w.day, kind: 'club',
    title: best.nameZh + ' 收到其他团队的邀请',
    body: '下周结束前可在个人团队中支付一周薪酬留任，否则对方将离职。',
  })
}

export function staffReview(w: WorldState): void {
  for (let i = w.staff.length - 1; i >= 0; i--) {
    const member = w.staff[i]
    if (member.approached) {
      w.staff.splice(i, 1)
      w.news.unshift({
        id: 'resign:' + w.season + ':' + member.id, season: w.season, week: w.week, day: w.day,
        kind: 'club', title: member.nameZh + ' 转投其他团队', body: '已停止计薪，可在个人团队中招聘替代人选。',
      })
      continue
    }
    member.serviceWeeks = (member.serviceWeeks ?? 0) + 1
    if (member.contractWeeks) member.contractWeeks--
    if (member.serviceWeeks % 8 === 0) member.quality = Math.min(95, member.quality + 1)
  }
  if (w.week === 19) approaches(w)
}
