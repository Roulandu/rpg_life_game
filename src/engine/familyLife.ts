import { clamp, familyWeek, nationOf } from '../domain'
import type { Household, WorldState } from '../domain'
import { adjustRelationship, getRelationshipByRole } from './relationships'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'

export function keepFamilyNote(w: WorldState, d: Household, text: string, privateNote = false) {
  d.memories.unshift({ season: w.season, week: Math.min(w.week, w.totalWeeks), text, private: privateNote })
  if (d.memories.length > 24) d.memories.pop()
  return text
}

export function familySupport(w: WorldState, trust: number, mood: number) {
  adjustRelationship(getRelationshipByRole(w, 'family'), trust)
  const user = w.players[w.playerId]
  user.morale = clamp(user.morale + mood, 0, 100)
}

function familyMoment(w: WorldState, d: Household) {
  const i = (d.visits - 1) % 3
  const child = d.children[(d.visits - 1) % Math.max(1, d.children.length)]
  if (!child) return ['聊起小时候的第一场比赛。', '一起整理旧相册，找到了青训时的合照。', '向家人学了一道家乡菜。'][i]
  const age = w.season - child.birth
  if (age < 4) return child.name + ['在客厅追着小皮球跑。', '听着睡前故事睡着了。', '在全家福里笑得最开心。'][i]
  if (age < 12) return child.name + ['带来一幅球场的画。', '约你在公园练传球。', '想穿着你的球衣去看比赛。'][i]
  if (age < 18) return child.name + ['聊起了学校里的选择。', '问你如何面对比赛失利。', '教你用新相机拍球场。'][i]
  return child.name + ['和你聊起独立生活的打算。', '做了一桌家常菜，等你回来。', '陪你重看职业首秀的录像。'][i]
}

export function visitFamily(w: WorldState, planned: boolean) {
  const d = w.office?.family
  if (!d || d.last === familyWeek(w)) return null
  d.last = familyWeek(w)
  d.visits++
  if (!planned) familySupport(w, 2, 2)
  if (d.romance && d.partner) d.partner.bond = Math.min(100, d.partner.bond + 3)
  return keepFamilyNote(w, d, familyMoment(w, d))
}

export function familyRelocation(w: WorldState, from: string, to: string) {
  const d = w.office?.family
  if (!d || from === to) return
  d.home ??= from
  delete d.apart
  d.apartWeeks = 0
  const text = d.home === to ? '回到家人身边，结束异地生活。' : '前往' + nationOf(to) + '踢球，和家人商量是否搬迁。'
  keepFamilyNote(w, d, text)
}

export function relocateHome(w: WorldState, d: Household, move: boolean) {
  if (!move) {
    d.apart = true
    return keepFamilyNote(w, d, '家人留在原居地，先保持两地生活。')
  }
  settleCash(w.finance, -50000)
  pushFinanceLedger(w, 'expense', -50000, '家庭搬迁')
  d.home = w.clubs[w.clubId].countryCode
  delete d.apart
  d.apartWeeks = 0
  familySupport(w, 4, 3)
  return keepFamilyNote(w, d, '家人搬到' + nationOf(d.home) + '，重新团聚。')
}

export function reviewFamily(w: WorldState) {
  const d = w.office?.family
  if (!d || d.reviewed === familyWeek(w) || w.retired) return
  if (!d.partner && !d.home) return
  d.reviewed = familyWeek(w)
  const away = d.home && d.home !== w.clubs[w.clubId].countryCode
  const missed = d.last === undefined || familyWeek(w) - d.last >= 4
  if (away) reviewDistance(w, d, missed)
  if (d.romance && d.partner) reviewCouple(w, d, d.partner, missed, !!away)
}

function reviewDistance(w: WorldState, d: Household, missed: boolean) {
  d.apartWeeks = (d.apartWeeks ?? 0) + 1
  if (missed && d.apartWeeks % 4 === 0) {
    familySupport(w, -3, -2)
    keepFamilyNote(w, d, '异地四周未能相聚，家人信任 −3，士气 −2。')
  }
}

function reviewCouple(w: WorldState, d: Household, p: NonNullable<Household['partner']>, missed: boolean, away: boolean) {
  p.weeks++
  if (p.weeks % 4 === 0 && missed) {
    p.bond = Math.max(0, p.bond - (away ? 5 : 2))
    const reminders = ['最近很少相处，伴侣希望留一点时间给彼此。', '下一次休息日，要不要一起吃顿晚饭？', '伴侣想和你一起计划假期。']
    keepFamilyNote(w, d, reminders[(p.weeks / 4) % 3], true)
  }
}
