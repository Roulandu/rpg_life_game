import { clamp, contactKey, contactTitle } from '../domain'
import { connection, remember, reviewMemories } from './contactMemory'
import type { Relationship, WorldState } from '../domain'
import { adjustRelationship } from './relationships'
import { answerPress } from './media'

function weekIndex(w: WorldState) {
  return w.season * w.totalWeeks + w.week
}

/** 只匹配本周需兑现的约定。教练换队后不沿用旧俱乐部关系。 */
export function dueAppointment(w: WorldState): Relationship | undefined {
  const bonds = w.office?.connections
  if (!bonds || w.retired) return undefined
  const current = weekIndex(w)
  return Object.values(w.relationships).find(r => r.role !== 'family' && bonds[contactKey(r, w.clubId)]?.due === current)
}

function appointment(w: WorldState, r: Relationship): string {
  if (r.role === 'agent') return '一起复核合同条款'
  if (r.role === 'coach') return '复盘近期训练'
  if (r.role === 'legend') return '请教比赛阅读'
  if (contactTitle(w, r) === '昔日队友') return '和老队友通话'
  const player = w.players[r.id.slice('rel:teammate:'.length)]
  if (player?.position === w.players[w.playerId].position) return '与同位置队友进行加练'
  return '一起复盘配合'
}

const difference = (a: number, b: number) => Math.round((a - b) * 10) / 10

export function keepAppointment(w: WorldState, person: Relationship) {
  const bond = connection(w, person)
  if (person.role === 'family') {
    delete bond.due
    const before = person.trust
    adjustRelationship(person, 4, -2)
    person.lastInteractionWeek = w.week
    const text = '与家人谈心，信任 +' + difference(person.trust, before)
    remember(w, person, { kind: '对话', weight: 2, text: '赛前收到家人的鼓励', reply: '放开去踢。无论结果如何，我们都支持你。' })
    return text + '。家人说，放开去踢。'
  }
  if (resting(w, person)) {
    bond.due = weekIndex(w) + 1
    const text = '加练延期，今天一起看录像。等你康复再上场。'
    remember(w, person, { kind: '约定', weight: 2, text, reply: '先把伤养好，我等你。' })
    return text
  }
  return meet(w, person)
}

function meet(w: WorldState, person: Relationship) {
  const bond = connection(w, person)
  const topic = appointment(w, person)
  const kept = (bond.due ?? -1) >= weekIndex(w)
  const text = kept ? '兑现约定，' + topic : '约定下周' + topic
  const p = w.players[w.playerId]
  const morale = p.morale
  const trust = person.trust
  if (kept) {
    delete bond.due
    p.morale = clamp(p.morale + 3, 0, 100)
  } else bond.due = weekIndex(w) + 1
  adjustRelationship(person, kept ? 6 : 4, kept ? -4 : -2)
  person.lastInteractionWeek = w.week
  const result = text + '，信任 +' + difference(person.trust, trust) + (kept ? '、士气 +' + difference(p.morale, morale) : '')
  remember(w, person, { kind: kept ? '赴约' : '约定', weight: kept ? 3 : 2, text: result,
    reply: kept ? '谢谢你记得我们的约定。' : '说好了，下周见。' })
  return kept ? result : '与' + person.nameZh + '谈心，' + result
}

function resting(w: WorldState, r: Relationship) {
  return r.role === 'teammate' && !!(w.players[w.playerId].injury || w.players[r.id.slice('rel:teammate:'.length)]?.injury)
}

export function reviewPromises(w: WorldState) {
  const office = w.office!
  if (office.statement && office.statement.expires <= weekIndex(w)) delete office.statement
  for (const person of Object.values(w.relationships)) {
    const bond = office.connections?.[contactKey(person, w.clubId)]
    if (!bond?.due || bond.due > weekIndex(w)) continue
    if (resting(w, person)) {
      bond.due = weekIndex(w) + 1
      continue
    }
    delete bond.due
    if (person.role === 'family') continue
    const { trust, tension } = person
    adjustRelationship(person, -3, 3)
    const text = '错过约定，信任 −' + difference(trust, person.trust) + '、紧张 +' + difference(person.tension, tension)
    remember(w, person, { kind: '失约', weight: 3, text })
    w.news.unshift({ id: 'promise:' + weekIndex(w) + ':' + person.id, kind: 'club',
      season: w.season, week: w.week, day: w.day, title: person.nameZh + ' · 错过约定', body: text })
  }
  reviewMemories(w)
}

export { postMatchReaction } from './media'

export function debrief(w: WorldState, id: string) {
  const text = answerPress(w, id)
  if (!text) return null
  for (const person of Object.values(w.relationships)) {
    if (['teammate', 'fan', 'media'].includes(person.role)) remember(w, person, { kind: '采访', weight: 1, text })
  }
  return text
}
