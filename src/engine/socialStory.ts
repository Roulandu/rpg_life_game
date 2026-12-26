import { clamp } from '../domain'
import type { MatchReport, Relationship, WorldState } from '../domain'
import { adjustRelationship, adjustRoleTrust } from './relationships'

function weekIndex(w: WorldState) {
  return w.season * w.totalWeeks + w.week
}

function connection(w: WorldState, person: Relationship) {
  const all = w.office!.connections ??= {}
  const key = person.id + ':' + person.nameZh
  return all[key] ??= { name: person.nameZh, entries: [] }
}

function remember(w: WorldState, person: Relationship, text: string) {
  const bond = connection(w, person)
  bond.entries.unshift(w.season + ' 第' + w.week + '周 · ' + text)
  if (bond.entries.length > 6) bond.entries.length = 6
}

function appointment(w: WorldState, r: Relationship): string {
  if (r.role === 'family') return '留一晚和家人吃饭'
  if (r.role === 'agent') return '一起复核合同条款'
  if (r.role === 'coach') return '复盘近期训练'
  if (r.role === 'legend') return '请教比赛阅读'
  const player = w.players[r.id.slice('rel:teammate:'.length)]
  if (player?.position === w.players[w.playerId].position) return '与同位置队友进行加练'
  return '一起复盘配合'
}

export function keepAppointment(w: WorldState, person: Relationship) {
  const bond = connection(w, person)
  const topic = appointment(w, person)
  const kept = bond.due !== undefined && bond.due >= weekIndex(w)
  const text = kept ? '兑现约定，' + topic : '与' + person.nameZh + '谈心，约定下周' + topic
  if (kept) {
    delete bond.due
    const p = w.players[w.playerId]
    p.morale = clamp(p.morale + 3, 0, 100)
  } else bond.due = weekIndex(w) + 1
  adjustRelationship(person, kept ? 6 : 4, kept ? -4 : -2)
  person.lastInteractionWeek = w.week
  remember(w, person, kept ? text : '约定下周' + topic)
  return text + (kept ? '，信任 +6、士气 +3' : '，信任 +4')
}

export function reviewPromises(w: WorldState) {
  const office = w.office!
  if (office.statement && office.statement.expires <= weekIndex(w)) delete office.statement
  for (const person of Object.values(w.relationships)) {
    const bond = office.connections?.[person.id + ':' + person.nameZh]
    if (!bond?.due || bond.due > weekIndex(w)) continue
    delete bond.due
    adjustRelationship(person, -3, 3)
    const text = '错过约定，信任 −3、紧张 +3'
    remember(w, person, text)
    w.news.unshift({ id: 'promise:' + weekIndex(w) + ':' + person.id, kind: 'club',
      season: w.season, week: w.week, day: w.day, title: person.nameZh + ' · 错过约定', body: text })
  }
}

export function statement(w: WorldState, bold: boolean) {
  if (w.office!.statement) return false
  w.office!.statement = { club: w.clubId, expires: weekIndex(w) + 1, bold }
  return true
}

function reactionText(report: MatchReport, bold?: boolean) {
  if (bold === undefined) return report.mediaReaction || '赛后采访开放，可回应本场表现。'
  if (!bold) return '赛前你感谢了全队，更衣室认可这份支持。'
  return report.userStarted ? '赛前争取主力后，你在本场获得首发。' : '赛前争取主力后，本场未能首发。'
}

function reactions(report: MatchReport, bold?: boolean) {
  const text = reactionText(report, bold)
  const good = (report.userRating ?? 0) >= 7 || report.userGoals + report.userAssists > 0
  const fan = !report.userPlayed ? '球迷期待你获得机会。' : good ? '看台上响起了你的名字。' : '球迷希望下场表现更好。'
  const room = bold && !report.userStarted ? '队友对赛前表态有些不满。' : '队友准备一起复盘。'
  return { text, fan, room }
}

function consumeStatement(w: WorldState) {
  const promise = w.office!.statement
  delete w.office!.statement
  if (promise?.club === w.clubId && promise.expires >= weekIndex(w)) return promise.bold
  return undefined
}

export function postMatchReaction(w: WorldState, report: MatchReport) {
  const o = w.office
  if (!o || report.status !== 'final' || report.fixtureId.startsWith('national:')) return
  if (o.press?.fixture === report.fixtureId) return
  const bold = consumeStatement(w)
  const { text, fan, room } = reactions(report, bold)
  o.press = { fixture: report.fixtureId, text, fan, room }
  if (bold !== undefined) {
    adjustRoleTrust(w, 'teammate', bold && !report.userStarted ? -2 : 1)
    w.news.unshift({ id: 'reaction:' + report.fixtureId, kind: 'media', title: '赛前表态有了回应',
      season: w.season, week: w.week, day: w.day, body: text + fan + room })
  }
}

export function debrief(w: WorldState, id: string) {
  const press = w.office!.press
  if (!press || press.response || !['credit', 'pressure'].includes(id)) return null
  const credit = id === 'credit'
  const player = w.players[w.playerId]
  adjustRoleTrust(w, 'teammate', credit ? 2 : -1)
  adjustRoleTrust(w, 'fan', credit ? 1 : 3)
  player.reputation.media = clamp(player.reputation.media + (credit ? 1 : 3), 0, 100)
  press.response = credit ? '感谢队友，队友信任 +2、球迷信任 +1' : '主动承担压力，球迷信任 +3、队友信任 −1'
  for (const person of Object.values(w.relationships)) {
    if (['teammate', 'fan', 'media'].includes(person.role)) remember(w, person, press.response)
  }
  return press.response
}
