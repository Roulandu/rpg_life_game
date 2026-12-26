import type { WorldState } from '../domain'
import { formatMoney } from '../lib'
import { rememberLeague } from './leagueArchive'
import { prepareDestination } from './foreignCalendar'
import { divisionIds, saveStandings } from './foreignStandings'
import { applyPromotion, promotionResult } from './promotion'

export function retainHome(w: WorldState) {
  const players = { ...w.players }
  delete players[w.playerId]
  w.loanHome = { players, clubs: w.clubs, leagues: w.leagues }
}

/** 母国使用自己的赛果和杯赛，不继承租入国的洲际资格。 */
export function finishHomeSeason(w: WorldState) {
  const home = w.loanHome
  const parent = w.office?.loan?.parent
  const record = w.international
  if (!home || !parent || !record?.pyramid) return
  const end = { ...w, week: w.totalWeeks + 1, day: 1 }
  const fixtures = prepareDestination(end, home, parent)
  const view = { ...end, ...home, fixtures, clubId: parent, week: w.totalWeeks }
  applyPromotion(view, promotionResult(view))
  const code = home.clubs[parent].countryCode
  record.pyramid[code] = { ...divisionIds(view), champion: record.qualified?.[0], scores: {} }
}

export function restoreHome(w: WorldState, parent: string, ending: boolean) {
  const home = w.loanHome!
  const host = w.clubs[w.clubId]
  rememberLeague(w, 0, ending)
  if (!ending) {
    saveStandings(w, host.countryCode)
    delete w.international!.qualified
    delete w.international!.playoffs
  }
  w.fixtures = ending ? {} : prepareDestination(w, home, parent)
  w.leagues = home.leagues
  w.clubs = { ...home.clubs, [host.id]: host }
  w.players = { ...home.players, ...w.players }
  w.lastMatch = null
}

export function closeLoan(w: WorldState, ending: boolean) {
  const office = w.office!
  const loan = office.loan!
  if (w.loanHome) {
    w.clubs = w.loanHome.clubs
    w.players = { ...w.loanHome.players, [w.playerId]: w.players[w.playerId] }
    delete w.loanHome
  }
  const title = '租借结束，回到' + w.clubs[loan.parent].nameZh
  const paid = '母队承担 ' + formatMoney(loan.parentPaid ?? 0) + '，租入队承担 ' + formatMoney(loan.hostPaid ?? 0)
  if (ending) w.news.unshift({
    id: 'loan:end:' + w.season, kind: 'club', season: w.season, week: w.totalWeeks, title, body: paid,
  })
  delete office.loan
  delete office.promise
  delete office.playingTime
  return title + ' · ' + paid
}