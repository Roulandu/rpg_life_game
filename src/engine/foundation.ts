import { beneficiary, clamp, displayName, foundationOptions } from '../domain'
import type { Foundation, Project, WorldState } from '../domain'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'

function support(w: WorldState, d: Foundation, id: Project, cost: number, target?: string) {
  if (id === 'home') beneficiary(w, d.home)!.budget += cost
  if (id === 'school') d.founder = w.playerId
  if (id === 'coach') w.clubs[w.clubId].coach.quality++
  if (id === 'pitch') {
    const rep = w.players[w.playerId].reputation
    rep.fanbase = Math.min(100, rep.fanbase + 2)
  }
  if (!target) return
  const p = w.players[target]
  if (id === 'grant') p.potential = Math.min(96, p.potential + 2)
  if (id === 'care' && p.injury) {
    p.injury.daysLeft -= 3
    if (p.injury.daysLeft <= 0) p.injury = null
  }
}

export function fund(w: WorldState, id: Project) {
  const d = w.office?.foundation
  const offer = foundationOptions(w).find(o => o.id === id)
  if (!d || !offer || offer.reason) return null
  const { cost, label, detail, target } = offer
  support(w, d, id, cost, target)
  settleCash(w.finance, -cost)
  pushFinanceLedger(w, 'expense', -cost, '足球公益 · ' + label, 'activity')
  d.spent += cost
  d.counts[id]++
  const description = label + ' £' + cost / 100 + ' · ' + detail
  d.recent.unshift({ season: w.season, week: w.week, id, description })
  d.recent.length = Math.min(32, d.recent.length)
  return description
}

function placement(w: WorldState, d: Foundation, season: number) {
  const ids = new Set([d.home, w.clubId, ...Object.keys(w.clubs).sort()])
  for (const id of ids) {
    const key = w.clubs[id]?.squadIds.find(k => k.startsWith('academy:' + season + ':' + id + ':'))
    if (key) return w.players[key]
  }
}

export function graduate(w: WorldState) {
  const d = w.office?.foundation
  const season = w.season + 1
  if (!d?.founder || d.graduates.some(g => g.season === season)) return
  const p = placement(w, d, season)
  if (!p) return
  const club = w.clubs[p.clubId]
  p.potential = clamp(p.potential + 4, 45, 99)
  p.attributes.technique = Math.min(96, p.attributes.technique + 2)
  const name = displayName(p)
  d.graduates.unshift({ season, id: p.id, name, club: club.id, team: club.nameZh, potential: p.potential, founder: d.founder })
  w.news.unshift({
    id: 'graduate:' + p.id, season, week: 1, title: '足球学校 · ' + name + '毕业',
    body: name + '拿到了' + club.nameZh + '的职业合同，可在足球公益中查看近况。', kind: 'club',
  })
  w.news.length = Math.min(w.news.length, 80)
}
