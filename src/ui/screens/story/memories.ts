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
  if (!last) return legacy ?? ''
  return last.reply ? `${last.text} “${last.reply}”` : last.text
}

function appointments(world: WorldState) {
  const people = Object.values(world.relationships)
  const notes = people.flatMap(person => {
    const bond = world.office?.connections?.[contactKey(person, world.clubId)]
    if (!bond) return []
    const last = bond.facts?.[0]
    const promise = bond.due && !world.retired ? '记得赴约。' : ''
    const memory = recalled(last, bond.entries[0])
    if (!promise && !memory) return []
    return [{ text: `${contactTitle(world, person)}${person.nameZh} · ${promise}${memory}`,
      priority: promise ? 1 : 0, when: last ? last.season * 400 + last.week * 7 + last.day : 0 }]
  })
  return notes.sort((a, b) => b.priority - a.priority || b.when - a.when)
}

export function chaptersRemembered(world: WorldState) {
  const office = world.office
  const rival = office?.rival
  const meeting = nextMeeting(world)
  const encounter = rival?.meetings[0] ? `${rival.name} · ${rival.meetings[0]}` : ''
  const deal = office?.transfers?.[0]
  const decision = deal ? `${deal.season} 年第 ${deal.week} 周 · ${deal.kind}，${deal.from} → ${deal.to}。` : ''
  const follow = world.retired ? [] : upcomingStories(world).map(s =>
    `${s.label} · ${s.remaining ? '最快 ' + s.remaining + ' 天后' : '等待空闲日'}，留意消息。`)
  const people = appointments(world)
  const due = people.filter(p => p.priority).map(p => p.text)
  const remembered = people.filter(p => !p.priority).map(p => p.text)
  return [...due, meeting, ...follow, ...remembered, decision, meeting ? '' : encounter,
    office?.press?.room, rival?.transfers[0]].filter((line): line is string => Boolean(line))
}
