import { clamp, competitionWeeks, continentalPrize } from '../domain'
import type { CupGame, WorldState } from '../domain'
import { formatMoney } from '../lib'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'

/** 仅由杯赛登记结果的两个入口调用。平局没有胜场奖，其他队夺冠只发布新闻。 */
export function continentalRewards(w: WorldState, game: CupGame, round: number) {
  const prize = continentalPrize(round)
  if (!prize || !game.winner) return
  const final = round === competitionWeeks.continental.length
  const won = game.winner === w.clubId
  if (!won && !final) return
  const title = '洲际杯' + prize.label
  const winner = w.international!.cup!.teams.find(t => t.id === game.winner)!
  let body = winner.name + (final ? '捧起洲际杯。' : '赢得比赛。')
  if (won) {
    const rep = w.players[w.playerId].reputation
    const before = rep.continental
    rep.continental = clamp(before + prize.reputation, 0, 100)
    settleCash(w.finance, prize.amount)
    pushFinanceLedger(w, 'bonus', prize.amount, title + '奖金')
    const gained = Math.round((rep.continental - before) * 10) / 10
    body += '球队奖金 ' + formatMoney(prize.amount) + '，洲际声望 +' + gained + '。'
  }
  w.news.unshift({
    id: 'continental:award:' + w.season + ':' + round, season: w.season, week: w.week, day: w.day,
    title, body, kind: final ? 'award' : 'match',
  })
}