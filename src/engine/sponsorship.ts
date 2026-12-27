import { brands, clamp, sponsorRenewal, type WorldState } from '../domain'
import { exposure } from './fameReview'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'

export function sponsorOffer(w: WorldState) {
  const rep = w.players[w.playerId].reputation
  const score = (rep.national + rep.fanbase) / 2 + (w.office?.publicity?.interest ?? 0)
  return { ...brands[score >= 65 ? 2 : score >= 35 ? 1 : 0] }
}

function sign(w: WorldState) {
  if (w.office!.sponsor) return null
  const deal = sponsorOffer(w)
  w.office!.sponsor = { ...deal, due: Math.min(w.totalWeeks, w.week + 3), misses: 0, fulfilled: false }
  w.finance.sponsorships.push({ ...deal, endSeason: w.season })
  return '已签约' + deal.name
}

type Activity = 'sponsor' | 'shoot' | 'brandVisit' | 'renewSponsor'

export function sponsorAction(w: WorldState, type: Activity) {
  if (type === 'sponsor') return sign(w)
  const deal = w.office!.sponsor
  if (!deal) return null
  if (type === 'renewSponsor') {
    if (!sponsorRenewal(w)?.available) return null
    w.finance.sponsorships.find(p => p.name === deal.name)!.endSeason = w.season + 1
    return deal.name + ' 已续签，下一赛季执行新价格'
  }
  return attend(w, type === 'shoot')
}

function attend(w: WorldState, shoot: boolean) {
  const deal = w.office!.sponsor!
  const p = w.players[w.playerId]
  if (deal.fulfilled || p.fitness < (shoot ? 15 : 10)) return null
  p.fitness -= shoot ? 8 : 5
  p.reputation.media = clamp(p.reputation.media + (shoot ? 3 : 1), 0, 100)
  p.reputation.fanbase = clamp(p.reputation.fanbase + (shoot ? 1 : 3), 0, 100)
  exposure(w, shoot ? 8 : 5)
  deal.fulfilled = true
  return shoot ? '已完成本期广告拍摄，体能减少 8' : '已出席品牌见面会，体能减少 5'
}

function announce(w: WorldState, title: string, body: string) {
  w.news.unshift({ id: ['brand', w.season, w.week, w.office!.sequence++].join(':'),
    season: w.season, week: w.week, day: w.day, title, body, kind: 'media' })
  w.news = w.news.slice(0, 80)
}

function miss(w: WorldState) {
  const deal = w.office!.sponsor!
  deal.misses++
  settleCash(w.finance, -deal.weekly)
  pushFinanceLedger(w, 'expense', -deal.weekly, '代言违约金', 'penalty')
  const rep = w.players[w.playerId].reputation
  rep.media = clamp(rep.media - 3, 0, 100)
  rep.fanbase = clamp(rep.fanbase - 1, 0, 100)
  const title = deal.misses >= 2 ? '品牌解约' : '品牌履约提醒'
  announce(w, title, deal.name + ' 本期缺席，扣除一周代言费。本季累计违约 ' + deal.misses + ' 次。')
}

/** 周薪已经按原价结清，再换约，避免续签当周产生两份收入。 */
export function sponsorshipReview(w: WorldState) {
  const deal = w.office!.sponsor
  if (!deal || deal.due !== w.week) return
  if (!deal.fulfilled) miss(w)
  const renewal = sponsorRenewal(w)
  if (w.week === w.totalWeeks && renewal?.renewed && deal.fulfilled) {
    deal.weekly = renewal.nextWeekly
    w.finance.sponsorships.find(p => p.name === deal.name)!.weekly = deal.weekly
    deal.due = 4
    deal.fulfilled = false
    deal.misses = 0
    announce(w, '品牌续约生效', deal.name + ' 的新合同已生效，下次履约截止新赛季第 4 周。')
  } else if (deal.misses >= 2 || w.week === w.totalWeeks) {
    if (deal.misses < 2) announce(w, '代言到期', deal.name + ' 合同到期，可在职业中心重新选择品牌。')
    w.finance.sponsorships = w.finance.sponsorships.filter(d => d.name !== deal.name)
    delete w.office!.sponsor
  } else {
    deal.fulfilled = false
    deal.due = Math.min(w.totalWeeks, w.week + 4)
  }
}