import { nations } from '../domain'
import type { WorldState } from '../domain'
import { divisionIds, foreignCalendar } from './foreignStandings'
import { finishHomeSeason } from './loans'
import { applyPromotion, promotionResult } from './promotion'

function endForeignSeason(w: WorldState, code: string) {
  const { teams, leagues, fixtures } = foreignCalendar(w, code, true)
  const sample = w.clubs[w.clubId]
  const clubs = Object.fromEntries([...teams.values()].map(t => [t.id, {
    ...sample, id: t.id, nameZh: t.name, countryCode: code, squadIds: [],
    strength: { ...sample.strength, overall: t.strength },
  }]))
  const record = { ...w.international! }
  const view = { ...w, clubs, fixtures, leagues, international: record }
  applyPromotion(view, promotionResult(view))
  return { ...divisionIds(view), champion: record.qualified![0], scores: {} }
}

function clearBackgroundStats(w: WorldState) {
  for (const archive of Object.values(w.departed ?? {})) archive.stats = {}
}

/** 当前国家已由真实联赛结算，其余国家只保留升降级与冠军。 */
export function finishForeignSeason(w: WorldState) {
  const record = w.international
  if (!record || w.season < record.start) return
  const pyramid = record.pyramid ??= {}
  clearBackgroundStats(w)
  const active = w.clubs[w.clubId].countryCode
  const parent = w.office?.loan?.parent
  const homeCode = parent && w.loanHome?.clubs[parent].countryCode
  for (const { code } of nations) {
    if (code === homeCode) continue
    pyramid[code] = code === active
      ? { ...divisionIds(w), champion: record.qualified?.[0], scores: {} }
      : endForeignSeason(w, code)
  }
  finishHomeSeason(w)
}
