import { PROMISE_GAMES, promisedMinutes } from '../domain'
import type { MatchReport, WorldState } from '../domain'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'
import { adjustRoleTrust } from './relationships'

/** 仅在首次终场时计入可出战联赛。伤退时按战报实际分钟累计。 */
export function reviewPlayingTime(w: WorldState, report: MatchReport) {
  const record = w.office?.playingTime
  if (!record || record.clubId !== w.clubId || record.games >= PROMISE_GAMES) return
  record.games++
  if (report.userPlayed) record.minutes += report.userMinutes
  if (record.games !== PROMISE_GAMES) return
  const target = promisedMinutes(w.office?.promise)
  const met = record.minutes >= target
  if (met) {
    adjustRoleTrust(w, 'coach', 4, -2)
  } else {
    const compensation = w.players[w.playerId].contract.wageWeekly * 2
    settleCash(w.finance, compensation)
    pushFinanceLedger(w, 'bonus', compensation, '出场承诺违约补偿')
    adjustRoleTrust(w, 'coach', 0, 8)
  }
  const result = met ? '教练信任提升。' : '俱乐部已补偿两周工资，教练关系趋紧。'
  w.news.unshift({
    id: 'playing-time:' + report.fixtureId, kind: 'club', season: w.season, week: w.week, day: w.day,
    title: met ? '球队兑现出场承诺' : '球队未兑现出场承诺',
    body: w.clubs[w.clubId].nameZh + '承诺 ' + target + ' 分钟，实际出场 ' + record.minutes + ' 分钟。' + result,
  })
  w.news = w.news.slice(0, 80)
}