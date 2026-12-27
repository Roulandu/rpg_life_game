import { canHandOver, captainChoices, currentCaptain, displayName } from '../../../domain'
import type { MatchReport, WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

type Props = { world: WorldState; match: MatchReport; paused?: boolean }

export function Armband({ world, match, paused }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  if (match.status === 'final') {
    if (!match.armband?.length) return null
    return <p className="card mb-3 p-3 text-xs leading-relaxed">队长袖标 · {match.armband.map(
      row => row.minute + '′ ' + row.name,
    ).join(' → ')}</p>
  }
  const wearer = currentCaptain(world, match)
  if (!wearer) return null
  const next = captainChoices(world, match).find(id => id !== world.playerId)
  const target = next && canHandOver(world, match, next) ? next : null
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-1 px-1 text-xs">
      <span className="text-teal">场上队长 · {displayName(wearer)}</span>
      {target && (paused ? <button type="button" className="btn-secondary min-h-11" disabled={busy}
        onClick={() => void act({ type: 'handOver', id: target })}>移交袖标给{displayName(world.players[target])}</button>
        : <span className="text-muted">暂停后可移交袖标</span>)}
    </div>
  )
}
