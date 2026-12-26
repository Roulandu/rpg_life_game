import type { WorldState } from './types'
import { foreignDivision } from './international'

export function loanPay(wage: number, days: number) {
  const total = Math.round(wage * days / 7)
  const hostPaid = Math.round(total * 0.6)
  return { hostPaid, parentPaid: total - hostPaid }
}

export function migrateLoan(w: WorldState) {
  delete w.loanHome
  const loan = w.office?.loan
  if (loan) Object.assign(loan, { days: 0, hostPaid: 0, parentPaid: 0 })
}

function validPlayer(home: NonNullable<WorldState['loanHome']>, key: string, clubId: string) {
  const player = home.players[key]
  return player?.id === key && player.clubId === clubId && !player.isUser
}

function validSquads(home: NonNullable<WorldState['loanHome']>, code: string) {
  const teams = [...foreignDivision(code), ...foreignDivision(code, 2)]
  const ids = new Set<string>()
  for (const { id } of teams) {
    const c = home.clubs[id]
    if (c?.id !== id || c.countryCode !== code || c.squadIds.length < 11) return false
    if (!home.leagues[c.leagueId]?.clubIds.includes(id)) return false
    for (const key of c.squadIds) {
      if (ids.has(key) || !validPlayer(home, key, id)) return false
      ids.add(key)
    }
  }
  return ids.size === Object.keys(home.players).length
}

function validLeagues(home: NonNullable<WorldState['loanHome']>, code: string) {
  if (Object.keys(home.leagues).length !== 2) return false
  for (const tier of [1, 2]) {
    const id = 'league:' + code + ':' + tier
    const league = home.leagues[id]
    if (league?.id !== id || league.tier !== tier || league.countryCode !== code) return false
    if (league.clubIds.length !== 20 || new Set(league.clubIds).size !== 20) return false
    if (!league.clubIds.every(key => home.clubs[key]?.leagueId === id)) return false
  }
  return true
}

function validReserve(w: WorldState, parent: string) {
  const home = w.loanHome
  if (!home) return Object.hasOwn(w.clubs, parent)
  const code = home.clubs[parent]?.countryCode
  if (!code || code === w.clubs[w.clubId]?.countryCode || !w.international?.pyramid?.[code]) return false
  if (Object.keys(home.clubs).length !== 40) return false
  if (Object.hasOwn(home.players, w.playerId)) return false
  return validLeagues(home, code) && validSquads(home, code)
}

export function validLoan(w: WorldState) {
  const loan = w.office?.loan
  if (!loan) return !w.loanHome
  const user = w.players[w.playerId]
  if (loan.parent === w.clubId || user?.contract.clubId !== loan.parent || loan.until !== w.season) return false
  if (!validReserve(w, loan.parent)) return false
  if (w.version < 27) return true
  if (loan.days === undefined || loan.days > w.totalWeeks * 7) return false
  const paid = loanPay(user.contract.wageWeekly, loan.days)
  return paid.parentPaid === loan.parentPaid && paid.hostPaid === loan.hostPaid
}