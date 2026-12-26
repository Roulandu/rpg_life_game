import { clamp, serviceLabel, sessionAvailable, type StaffMember, type WorldState } from '../domain'
import { grantExp } from './growth'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'

export function staffNews(w: WorldState, title: string, body: string) {
  const { season, week, day } = w
  w.news.unshift({ id: ['staff', season, week, day, w.office!.sequence++].join(':'), season, week, day,
    kind: 'club', title, body })
  w.news = w.news.slice(0, 80)
}

export function reviewService(w: WorldState, m: StaffMember) {
  m.serviceWeeks = (m.serviceWeeks ?? 0) + 1
  if (m.contractWeeks && --m.contractWeeks === 0) {
    staffNews(w, m.nameZh + ' 转为按周雇用', '现在解约没有补偿。可支付一周奖金续聘 12 周，保护跨季水平。')
  }
  if (m.serviceWeeks % 8) return
  m.quality = Math.min(95, m.quality + 1)
  staffNews(w, m.nameZh + ' · 合作满 ' + m.serviceWeeks + ' 周',
    '水平 ' + m.quality + '。在个人团队中安排' + serviceLabel[m.role] + '。未用机会不叠加。')
}

export function renewStaff(w: WorldState, id: string) {
  const m = w.staff.find(item => item.id === id)
  if (!m || m.approached || m.contractWeeks || w.finance.balance < m.weeklyCost) return null
  m.contractWeeks = 12
  settleCash(w.finance, -m.weeklyCost)
  pushFinanceLedger(w, 'expense', -m.weeklyCost, m.nameZh + ' 续聘奖金', 'staffContract')
  return m.nameZh + ' 续聘 12 周，已支付一周奖金'
}

export function staffSession(w: WorldState, id: string) {
  const m = w.staff.find(item => item.id === id)
  if (!m || !sessionAvailable(m)) return null
  const p = w.players[w.playerId]
  if (m.role === 'trainer' && p.injury) return null
  m.lastSession = Math.floor((m.serviceWeeks ?? 0) / 8)
  if (m.role === 'trainer') return m.nameZh + ' 带你加练，获得 ' + grantExp(w, 10, 'training') + ' 经验'
  const doctor = m.role === 'doctor'
  const key = doctor ? 'fitness' : 'morale'
  const before = p[key]
  p[key] = clamp(before + (doctor ? 6 : 5), 0, 100)
  const change = Math.round((p[key] - before) * 10) / 10
  return m.nameZh + (doctor ? ' 指导恢复，体能 +' : ' 进行心理疏导，士气 +') + change
}

export function offSeasonTeam(w: WorldState) {
  for (const m of w.staff) {
    if (m.contractWeeks || m.quality <= 40) continue
    m.quality = Math.max(40, m.quality - 2)
    staffNews(w, m.nameZh + ' 的协作状态回落', '按周雇用跨季，水平降至 ' + m.quality + '。续聘可保护下次换季。')
  }
}