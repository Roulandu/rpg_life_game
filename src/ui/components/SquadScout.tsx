import { useMemo, useState } from 'react'
import { POSITION_LABELS, type WorldState } from '../../domain'
import { scoutClub } from '../../store'

type Props = { world: WorldState; id: string; name: string }

export function SquadReport({ world, id }: Pick<Props, 'world' | 'id'>) {
  const team = useMemo(() => scoutClub(world, id), [world, id])
  if (!team) return <p>暂时无法取得球队名单</p>
  const position = world.players[world.playerId].position
  const rivals = team.squad.filter(p => p.position === position && p.id !== world.playerId)
  const rank = (p: typeof team.squad[number]) => Number(p.position === position) * 100 + p.ability
  return (
    <section aria-label={team.name + '阵容'} className="rounded-xl bg-card-2 p-3 text-left text-xs">
      <h4 className="font-semibold">{team.name} · {team.squad.length} 人</h4>
      <p className="my-2 text-accent">{POSITION_LABELS[position]} · 同位置竞争 {rivals.length} 人</p>
      <div className="max-h-56 overflow-y-auto" tabIndex={0}>
        <table className="w-full tabular-nums">
          <thead className="text-muted"><tr><th>球员</th><th>位置</th><th>年龄</th><th>能力</th></tr></thead>
          <tbody>{[...team.squad].sort((a, b) => rank(b) - rank(a)).map(p => (
            <tr key={p.id} className={p.position === position ? 'text-accent' : ''}>
              <td className="max-w-28 break-words py-1 pr-1">{p.name}</td>
              <td>{POSITION_LABELS[p.position]}</td><td>{p.age}</td><td>{p.ability}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  )
}

export function SquadScout({ world, id, name }: Props) {
  const [open, toggle] = useState(false)
  return (
    <div>
      <button type="button" aria-expanded={open} className="min-h-11 text-accent" onClick={() => toggle(!open)}>
        {open ? '收起名单' : '考察 ' + name}
      </button>
      {open && <SquadReport world={world} id={id} />}
    </div>
  )
}