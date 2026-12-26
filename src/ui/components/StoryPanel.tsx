import type { Relationship, WorldState } from '../../domain'
import { useGameStore } from '../../store'
import { Card, SectionTitle } from './Card'

export function StoryPanel({ world }: { world: WorldState }) {
  const press = world.office?.press
  const act = useGameStore(s => s.actOnCareer)
  if (!press) return null
  return (
    <section>
      <SectionTitle>赛后采访与球迷反馈</SectionTitle>
      <Card className="mb-3 space-y-2 text-xs leading-relaxed">
        <p>{press.text}</p>
        <p className="text-muted">{press.fan} {press.room}</p>
        {press.response ? <p className="text-accent">{press.response}</p> : (
          <div className="grid gap-2">
            <button className="btn-secondary text-xs" onClick={() => void act({ type: 'debrief', id: 'credit' })}>
              感谢全队 · 队友信任 +2、球迷信任 +1
            </button>
            <button className="btn-secondary text-xs" onClick={() => void act({ type: 'debrief', id: 'pressure' })}>
              承担压力 · 球迷信任 +3、队友信任 −1
            </button>
          </div>
        )}
      </Card>
    </section>
  )
}

export function ContactRow({ world, person, used }: { world: WorldState; person: Relationship; used: boolean }) {
  const act = useGameStore(s => s.actOnCareer)
  const memory = world.office?.connections?.[person.id + ':' + person.nameZh]
  const due = memory?.due
  return (
    <div className="border-t border-line-soft pt-2">
      <div className="flex items-center justify-between gap-2">
        <div><p>{person.nameZh}</p><p className="mt-1 text-muted">信任 {person.trust} · 紧张 {person.tension}</p></div>
        <button className="btn-secondary min-h-11 px-3 text-xs" aria-label={(due ? '兑现约定 · ' : '联系') + person.nameZh}
          disabled={used} onClick={() => void act({ type: 'visit', id: person.id })}>{due ? '兑现约定' : '谈心'}</button>
      </div>
      {due && <p className="mt-1 text-warn">第 {due % world.totalWeeks || world.totalWeeks} 周结束前赴约 · 失约信任 −3</p>}
      {memory && <details>
        <summary className="min-h-11 cursor-pointer py-3 text-muted">共同回忆 · {memory.entries.length}</summary>
        {memory.entries.map((entry, i) => <p key={i} className="pb-2 leading-relaxed">{entry}</p>)}
      </details>}
    </div>
  )
}
