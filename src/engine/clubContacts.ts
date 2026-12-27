import { cancelAppointment } from './contactMemory'
import { overall } from '../domain'
import type { Club, Relationship, WorldState } from '../domain'

type Contact = Relationship & { role: 'coach' | 'teammate' }
function clubMember(r: Relationship): r is Contact {
  return r.role === 'teammate' || r.role === 'coach'
}

export function changeContacts(w: WorldState, old: Club, next: Club): void {
  if (!w.international) return
  const former = w.international.former ??= {}
  const team = Object.values(w.relationships).filter(clubMember)
  former[old.id] = team
  for (const r of team) {
    cancelAppointment(w, r, old.id)
    delete w.relationships[r.id]
  }
  const previous = former[next.id] ?? []
  delete former[next.id]
  const coach = next.coach
  const appointed = w.office?.coaching?.changes.some(change => change.id === coach.id && change.club === next.id)
  const id = 'rel:coach:' + (appointed ? coach.id : w.playerId)
  w.relationships[id] = previous.find(r => r.id === id && r.role === 'coach' && r.name === coach.name) ?? {
    id, role: 'coach', trust: 50, tension: 0, name: coach.name, nameZh: coach.nameZh,
    summary: '新球队的教练会根据训练和比赛重新评估你。',
  }
  const position = w.players[w.playerId].position
  const known = new Set(previous.map(r => r.id))
  const familiar = (key: string) => Number(known.has('rel:teammate:' + key))
  const mates = next.squadIds.map(key => w.players[key]).filter(p => !p.isUser)
    .sort((a, b) => familiar(b.id) - familiar(a.id) ||
      Number(b.position === position) - Number(a.position === position) || overall(b) - overall(a))
  for (const mate of mates.slice(0, 3)) {
    const key = 'rel:teammate:' + mate.id
    w.relationships[key] = previous.find(r => r.id === key && r.name === mate.name) ?? {
      id: key, role: 'teammate', trust: 50, tension: 3, name: mate.name, nameZh: mate.nameZh,
      summary: mate.position === position ? '同位置的队友，训练和出场都需要竞争。' : '新队友，从更衣室认识彼此。',
    }
  }
}
