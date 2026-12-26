import { clamp } from '../domain'
import type { Relationship, WorldState } from '../domain'
import { adjustRelationship } from './relationships'
import { answerPress } from './media'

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

export { postMatchReaction } from './media'

export function debrief(w: WorldState, id: string) {
  const text = answerPress(w, id)
  if (!text) return null
  for (const person of Object.values(w.relationships)) {
    if (['teammate', 'fan', 'media'].includes(person.role)) remember(w, person, text)
  }
  return text
}
