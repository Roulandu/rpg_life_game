import { contactKey, contactTitle, trackedPlayer, upcomingStories, type MemoryFact, type WorldState } from '../../../domain'
import { nextFixtureOf, opponentOfClub } from '../../gameHelpers'

function nextMeeting(world: WorldState) {
  const rival = world.office?.rival
  if (!rival || rival.retired || world.retired) return ''
  const fixture = nextFixtureOf(world, world.clubId)
  const player = trackedPlayer(world, rival.id)
  if (!fixture || !player || player.clubId !== opponentOfClub(world, fixture, world.clubId)?.id) return ''
  const memory = rival.meetings[0]
  return memory ? `又要碰上${rival.name}了。还记得那场球吗？${memory}` : `下一场，${rival.name}所在的球队就在对面。你们有机会第一次同场。`
}

function recalled(last: MemoryFact | undefined, legacy: string | undefined) {
  if (/在更衣室为你打气，士气 [＋+−-]?0$/.test(last?.text ?? legacy ?? '')) return ''
  if (!last) return legacy ?? ''
  return last.reply ? `${last.text} “${last.reply}”` : last.text
}

type Bond = NonNullable<NonNullable<WorldState['office']>['connections']>[string]

function appointmentReminder(world: WorldState, bond: Bond) {
  if (world.retired || !bond.due) return ''
  const remaining = bond.due - (world.season * world.totalWeeks + world.week)
  if (remaining < 0) return ''
  const when = remaining === 0 ? '本周' : remaining === 1 ? '下周' : `${remaining} 周后`
  const fact = bond.facts?.find(f => f.kind === '约定')
  const original = fact?.text ?? bond.entries.find(line => line.includes('约定下周'))
  const topic = original?.replace(/^.*约定下周/, '').split('，信任')[0]
  return `${when}记得赴约${topic ? '，' + topic : ''}。`
}

function recentMemory(world: WorldState, last: MemoryFact | undefined) {
  if (!last || last.kind === '约定') return false
  const weeks = (world.season - last.season) * world.totalWeeks + world.week - last.week
  const days = weeks * 7 + world.day - last.day
  return days >= 0 && days < 7
}

function contactMessage(world: WorldState, bond: Bond, expanded: boolean) {
  const last = bond.facts?.[0]
  const reminder = appointmentReminder(world, bond)
  if (reminder) return { body: reminder, priority: true }
  if (!expanded && !recentMemory(world, last)) return
  const memory = recalled(last, bond.entries[0])
    .replace(/[，、](信任|士气|紧张) [＋+−-]?0(?![.\d])/g, '')
  if (!memory) return
  const history = last?.kind === '约定' ? '赴约记录 · ' : ''
  return { body: history + memory, priority: false }
}

function appointments(world: WorldState, expanded: boolean) {
  const people = Object.values(world.relationships)
  const notes = people.flatMap(person => {
    const bond = world.office?.connections?.[contactKey(person, world.clubId)]
    if (!bond) return []
    const last = bond.facts?.[0]
    const message = contactMessage(world, bond, expanded)
    if (!message) return []
    const title = contactTitle(world, person)
    const name = title === person.nameZh ? title : title + person.nameZh
    return [{ text: `${name} · ${message.body}`, priority: message.priority,
      due: bond.due ?? 0, when: last ? last.season * 400 + last.week * 7 + last.day : 0 }]
  })
  return notes.sort((a, b) => Number(b.priority) - Number(a.priority) || a.due - b.due || b.when - a.when)
}

function opponentStory(world: WorldState, expanded: boolean) {
  const rival = world.office?.rival
  const meeting = nextMeeting(world)
  const encounters = rival?.meetings.map(m => `${rival.name} · ${m}`) ?? []
  const recent = rival?.meetings[0]?.startsWith(`${world.season} 第${world.week}周`)
  const rematch = !meeting && recent ? encounters[0] : ''
  const earlier = expanded ? encounters.slice(meeting || rematch ? 1 : 0) : []
  return { meeting, rematch, earlier }
}

export function chaptersRemembered(world: WorldState, expanded = false) {
  const office = world.office
  const { meeting, rematch, earlier } = opponentStory(world, expanded)
  const deal = office?.transfers?.[0]
  const decision = deal ? `${deal.season} 年第 ${deal.week} 周 · ${deal.kind}，${deal.from} → ${deal.to}。` : ''
  const follow = world.retired ? [] : upcomingStories(world).map(s =>
    `${s.label} · ${s.remaining ? '最快 ' + s.remaining + ' 天后' : '等待空闲日'}，留意消息。`)
  const people = appointments(world, expanded)
  const due = people.filter(p => p.priority).map(p => p.text)
  const remembered = people.filter(p => !p.priority).map(p => p.text)
  return [...due, meeting, rematch, ...follow, ...remembered, decision, ...earlier,
    office?.press?.room, office?.rival?.transfers[0]].filter((line): line is string => Boolean(line))
}
