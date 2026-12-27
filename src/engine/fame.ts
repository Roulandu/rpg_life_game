import { clamp, familyWeek, fameOptions, type FameChoice, type WorldState, type Fame } from '../domain'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'
import { book, exposure, fameNote, interest } from './fameReview'
import { adjustRoleTrust } from './relationships'

function choose(w: WorldState, d: Fame, route: 'quiet' | 'star') {
  d.route = route
  d.changed = familyWeek(w)
  if (route === 'quiet') return fameNote(w, d, '选择低调生活，减少公开行程。')
  exposure(w, 12)
  book(w, d)
  return fameNote(w, d, '选择商业巨星，接受定期品牌邀约。')
}

function attend(w: WorldState, d: Fame) {
  const fee = d.duty!.fee
  delete d.duty
  const p = w.players[w.playerId]
  p.fitness -= 8
  p.reputation.media = clamp(p.reputation.media + 4, 0, 100)
  p.reputation.fanbase = clamp(p.reputation.fanbase + 2, 0, 100)
  interest(w, 2)
  exposure(w, 18)
  settleCash(w.finance, fee)
  pushFinanceLedger(w, 'other', fee, '品牌活动净出场费', 'otherIncome')
  d.done++
  return fameNote(w, d, '出席品牌活动，获得净出场费 £' + fee / 100 + '，体能 −8。')
}

function shield(w: WorldState, d: Fame) {
  d.shield = familyWeek(w)
  d.privacy = Math.min(100, d.privacy + 20)
  d.exposure = Math.max(0, d.exposure - 8)
  const rep = w.players[w.playerId].reputation
  rep.media = Math.max(0, rep.media - 2)
  return fameNote(w, d, '不再公开行程，私人空间增加，媒体声望 −2。')
}

export function fameAction(w: WorldState, id: FameChoice) {
  const d = w.office?.fame
  if (!d || !fameOptions(w).includes(id)) return null
  if (id === 'quiet' || id === 'star') return choose(w, d, id)
  if (id === 'attend') return attend(w, d)
  if (id === 'shield') return shield(w, d)
  delete d.request
  if (id === 'decline') return fameNote(w, d, '向亲友解释预算，婉拒了这次请求。')
  settleCash(w.finance, -25000)
  pushFinanceLedger(w, 'expense', -25000, '亲友求助 · 社区球队路费', 'activity')
  adjustRoleTrust(w, 'family', 5)
  return fameNote(w, d, '资助社区球队路费 £250，家人信任 +5。')
}
