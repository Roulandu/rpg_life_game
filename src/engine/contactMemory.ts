import { clamp, contactKey, contactTitle, type MemoryFact, type Relationship, type WorldState } from '../domain'
import { adjustRelationship } from './relationships'

type Note = Omit<MemoryFact, 'season' | 'week' | 'day'>
type Bond = NonNullable<NonNullable<WorldState['office']>['connections']>[string]

export function connection(w: WorldState, person: Relationship, club = w.clubId): Bond {
  const all = w.office!.connections ??= {}
  const key = contactKey(person, club)
  return all[key] ??= { name: person.nameZh, entries: [] }
}

export function remember(w: WorldState, person: Relationship, note: Note, club = w.clubId) {
  const bond = connection(w, person, club)
  const { season, week, day } = w
  const text = note.text.slice(0, 120)
  const facts = bond.facts ??= []
  facts.unshift({ ...note, text, season, week, day })
  if (facts.length > 12) facts.pop()
  bond.entries.unshift(season + ' 第' + week + '周 · ' + text)
  if (bond.entries.length > 6) bond.entries.length = 6
}

export function cancelAppointment(w: WorldState, person: Relationship, club: string, reason = '换队') {
  const bond = w.office?.connections?.[contactKey(person, club)]
  if (!bond?.due) return
  delete bond.due
  remember(w, person, { kind: '分别', weight: 2, text: '因' + reason + '取消约定，双方不算失约' }, club)
}

function replyFor(w: WorldState, person: Relationship) {
  const p = w.players[w.playerId]
  const title = contactTitle(w, person)
  if (title === '同位置竞争对手') return '首发凭表现争。下一次分组训练，我们直接交手。'
  if (title === '昔日队友') return '还记得我们一起加练的日子吗？有空再聚。'
  if (person.role === 'coach') return p.fitness < 65 ? '你需要恢复体能，再来谈首发。' : '训练要保持稳定，我会看你的状态和场上表现。'
  if (person.role === 'agent') return '合同到 ' + p.contract.endSeason + ' 年。看报价时，别漏了出场承诺。'
  if (person.role === 'family') return '踢得好坏都可以给家里打电话。今晚早点休息。'
  if (person.role === 'legend') return '接球前先回头看一眼，下一步就能快半拍。'
  return '我会留意你的跑位。下一场试试踢墙配合。'
}

export function listen(w: WorldState, person: Relationship) {
  const reply = replyFor(w, person)
  const trust = person.trust
  const tension = person.tension
  adjustRelationship(person, 2, -6)
  person.lastInteractionWeek = w.week
  const up = Math.round((person.trust - trust) * 10) / 10
  const down = Math.round((tension - person.tension) * 10) / 10
  const text = '听取建议，信任 +' + up + '、紧张 −' + down
  remember(w, person, { kind: '对话', weight: 2, text, reply })
  return person.nameZh + '说“' + reply + '” ' + text
}

function roomEvent(w: WorldState) {
  const mates = Object.values(w.relationships).filter(r =>
    r.role === 'teammate' && contactTitle(w, r) !== '昔日队友')
  const critic = mates.find(m => m.tension >= 25 || m.trust <= 30)
  const speaker = critic ?? mates.find(m => m.trust >= 70)
  if (!speaker) return
  const p = w.players[w.playerId]
  const before = p.morale
  p.morale = clamp(before + (critic ? -2 : 2), 0, 100)
  const delta = Math.round((p.morale - before) * 10) / 10
  const text = (critic ? '对近期配合提出异议' : '在更衣室为你打气') + '，士气 ' + (delta > 0 ? '+' : '') + delta
  remember(w, speaker, { kind: '更衣室', weight: 3, text })
  w.news.unshift({ id: 'room:' + w.season + ':' + w.week, kind: 'club', title: '更衣室的声音',
    season: w.season, week: w.week, day: w.day, body: speaker.nameZh + text })
  w.news = w.news.slice(0, 80)
}

function summarize(bond: Bond, w: WorldState) {
  if (!bond.facts?.length) return
  const highlights = [...bond.facts].sort((a, b) => b.weight - a.weight).slice(0, 2)
  const text = highlights.map(f => '第' + f.week + '周' + f.text).join('。')
  const digest = w.season + ' 第' + w.week + '周 · ' + bond.facts.length + ' 件事 · ' + text
  bond.digests = [digest.slice(0, 180), ...(bond.digests ?? [])].slice(0, 6)
  bond.facts = []
}

export function reviewMemories(w: WorldState) {
  const clock = w.office!.memoryClock!
  const index = w.season * w.totalWeeks + w.week
  if (clock.last === index) return
  clock.last = index
  clock.weeks = (clock.weeks + 1) % 4
  if (clock.weeks) return
  roomEvent(w)
  for (const bond of Object.values(w.office!.connections ?? {})) summarize(bond, w)
}