import { z } from 'zod'
import { displayName } from './names'
import type { WorldState } from './types'

const ids = ['pitch', 'school', 'grant', 'home', 'coach', 'care'] as const
export type Project = typeof ids[number]
const project = z.enum(ids)
const n = z.number().int().nonnegative()
const text = z.string().min(1).max(180)
const graduate = z.object({
  season: n, id: text, name: text, club: text, team: text, potential: n.max(99), founder: text,
}).strict()
const receipt = z.object({ season: n, week: n.min(1).max(38), id: project, description: text }).strict()
export const foundationSchema = z.object({
  home: text, team: text, source: z.enum(['首份合同', '转会记录', '生涯履历', '旧档现队']),
  spent: n, counts: z.record(project, n), recent: z.array(receipt).max(32),
  graduates: z.array(graduate), founder: text.optional(),
}).strict()
export type Foundation = z.infer<typeof foundationSchema>

export function newFoundation(home: string, team: string, source: Foundation['source'] = '首份合同'): Foundation {
  const counts = { pitch: 0, school: 0, grant: 0, home: 0, coach: 0, care: 0 }
  return { home, team, source, counts, spent: 0, recent: [], graduates: [] }
}

export function recoverFoundation(w: WorldState) {
  const deal = w.office?.transfers?.findLast(t => ['签约', '租借', '免签报到'].includes(t.kind))
  const prior = w.players[w.playerId]?.history?.find(h => h?.clubId && h.clubName)
  if (deal && (!prior || deal.season <= prior.season)) return newFoundation(deal.fromId, deal.from, '转会记录')
  if (prior) return newFoundation(prior.clubId, prior.clubName, '生涯履历')
  return newFoundation(w.clubId, w.clubs[w.clubId].nameZh, '旧档现队')
}

export function beneficiary(w: WorldState, id: string) {
  if (!id.startsWith('club:')) return
  return w.clubs[id] ?? w.loanHome?.clubs[id] ?? w.departed?.[id.split(':')[1]]?.clubs[id]
}

const costs = { pitch: 250000, school: 500000, grant: 30000, home: 100000, coach: 40000, care: 20000 }
const labels = {
  pitch: '修建球场', school: '创办足球学校', grant: '青少年助学', home: '捐助母队', coach: '教练进修', care: '伤病救助',
}

function targets(w: WorldState) {
  const squad = w.clubs[w.clubId].squadIds.map(id => w.players[id]).filter(p => p && !p.isUser)
  const grant = squad.filter(p => p.age <= 20 && p.potential < 96).sort((a, b) => a.age - b.age)[0]
  const care = squad.filter(p => p.injury).sort((a, b) => b.injury!.daysLeft - a.injury!.daysLeft)[0]
  return { grant, care }
}

function details(w: WorldState, d: Foundation) {
  const { grant, care } = targets(w)
  const coach = w.clubs[w.clubId].coach
  return {
    pitch: ['球迷基础 +2，解锁办学', ''],
    school: ['每年从真实青训补员中培养一人', d.counts.pitch ? '' : '需先修建球场'],
    home: [d.team + ' · 全额进入俱乐部预算', beneficiary(w, d.home) ? '' : '暂无可核验的母队账户'],
    coach: [coach.nameZh + ' · 执教能力 +1', coach.quality < 20 ? '' : '教练已达上限'],
    grant: [grant ? displayName(grant) + ' · 潜力 +2，最高 96' : '', grant ? '' : '暂无合适的年轻队友', grant?.id],
    care: [care ? displayName(care) + ' · 最多缩短 3 天伤期' : '', care ? '' : '暂无受伤队友', care?.id],
  }
}

export function foundationOptions(w: WorldState) {
  const d = w.office?.foundation
  if (!d || w.retired || w.pendingDayPlan || w.lastMatch?.status === 'live') return []
  const info = details(w, d)
  return ids.map(id => {
    const cost = costs[id]
    const [detail, blocked, target] = info[id]
    const once = id === 'pitch' || id === 'school'
    const used = once ? !!d.founder || d.counts[id] : d.recent.some(r => r.id === id && r.season === w.season)
    const reason = used ? (once ? '已建成' : '本季已资助') : blocked || (w.finance.balance < cost ? '余额不足' : '')
    return { id, cost, label: labels[id], detail, target, reason }
  })
}

export function graduateStatus(w: WorldState, g: Foundation['graduates'][number]) {
  const player = w.players[g.id] ?? w.loanHome?.players[g.id]
  if (player) {
    const team = w.clubs[player.clubId] ?? w.loanHome?.clubs[player.clubId]
    return (team?.nameZh ?? g.team) + ' · 在队 · ' + player.age + ' 岁 · 本季出场 ' + player.seasonStats.appearances
  }
  const retired = w.retiredPlayers?.[g.id]
  if (retired) return retired.season + ' 赛季退役'
  const archive = Object.values(w.departed ?? {}).find(a => a.players[g.id])
  return archive ? '离境存档 · ' + archive.season + ' 赛季' : '仅保留毕业记录'
}

function validReceipts(w: WorldState, d: Foundation) {
  const total = ids.reduce((v, id) => v + d.counts[id], 0)
  if (d.recent.length !== Math.min(32, total)) return false
  const keys = new Set(d.recent.map(r => r.season + ':' + r.id))
  if (keys.size !== d.recent.length) return false
  if (ids.some(id => d.recent.filter(r => r.id === id).length > d.counts[id])) return false
  return d.recent.every(r => r.season < w.season || (r.season === w.season && r.week <= w.week))
}

function validFounder(w: WorldState, d: Foundation) {
  if (!d.founder) return !d.counts.school
  if (d.founder === w.playerId) return !!d.counts.school
  return !d.counts.school && w.office?.heritage?.ancestors.some(a => a.id === d.founder && a.school)
}

export function validFoundation(w: WorldState) {
  const d = w.office?.foundation
  if (!d || d.counts.pitch > 1 || d.counts.school > d.counts.pitch) return false
  if (!validFounder(w, d)) return false
  if (d.spent !== ids.reduce((v, id) => v + d.counts[id] * costs[id], 0)) return false
  if (new Set(d.graduates.map(g => g.id)).size !== d.graduates.length) return false
  if (new Set(d.graduates.map(g => g.season)).size !== d.graduates.length) return false
  return d.graduates.every(g => g.founder === d.founder && g.season <= w.season && g.id.startsWith('academy:' + g.season + ':' + g.club + ':')) &&
    validReceipts(w, d)
}
