import { useState } from 'react'
import { Shirt } from 'lucide-react'
import { gameCaption, type MatchReport, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

export function ShirtExchange({ world, match }: { world: WorldState; match?: MatchReport }) {
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const [choice, choose] = useState({ game: '', id: '' })
  const offer = world.office?.souvenirs?.offer
  if (!offer || world.lastMatch?.status === 'live' || world.pendingDayPlan) return null
  const { game, options } = offer
  if (match && game.id !== match.season + ':' + match.fixtureId) return null
  const id = choice.game === game.id ? choice.id : ''
  return <section className="card-soft mb-4 space-y-2 p-3 text-sm">
    <strong className="flex items-center gap-2 text-teal"><Shirt size={18} />终场留念 · {game.season}</strong>
    <p>{gameCaption(game)}</p>
    <p className="text-xs text-muted">用你的 {game.ownNumber} 号球衣交换一件对手的球衣。下场比赛结束时失效。</p>
    <select aria-label="选择交换球衣的对手" value={id} disabled={busy}
      className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-transparent px-2"
      onChange={e => choose({ game: game.id, id: e.target.value })}>
      <option value="">选择对手</option>
      {options.map(p => <option key={p.id} value={p.id}>
        {p.number} 号 · {p.name}{p.goals ? ' · ' + p.goals + ' 球' : ''}
      </option>)}
    </select>
    <button type="button" className="btn-primary w-full" disabled={busy || !id}
      onClick={() => void act({ type: 'swapShirt', game: game.id, id })}>交换球衣</button>
  </section>
}
