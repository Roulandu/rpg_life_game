import { brands, type WorldState } from '../domain'

export function sponsorOffer(w: WorldState) {
  const { reputation, seasonStats } = w.players[w.playerId]
  const impact = seasonStats.ratingCount ? seasonStats.ratingSum / seasonStats.ratingCount - 6 : 0
  const score = (reputation.national + reputation.fanbase) / 2 + (w.office?.publicity?.interest ?? 0) + impact * 5
  return { ...brands[score >= 65 ? 2 : score >= 35 ? 1 : 0] }
}

export function signSponsor(w: WorldState) {
  if (w.finance.sponsorships.some(d => d.endSeason >= w.season)) return null
  const deal = sponsorOffer(w)
  w.finance.sponsorships.push({ ...deal, endSeason: w.season })
  return '已签约' + deal.name + '，本赛季自动计入周收入'
}
