import { useState } from 'react'
import { ChevronDown, Ticket } from 'lucide-react'
import { farewellGuests, farewellHosts, farewellView, type FarewellGame, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

type Props = { world: WorldState }
type Person = FarewellGame['host']

function Invitation({ world, host }: Props & { host: Person }) {
  const [ids, setIds] = useState<string[]>([])
  const act = useGameStore(s => s.actOnCareer)
  const guests = farewellGuests(world, host.id)
  return <div className="space-y-2">
    <p>邀请至多四位故人。搭档能提高配合成功率，宿敌会接受单挑，但对方反击也更危险。</p>
    <div className="grid max-h-48 overflow-auto sm:grid-cols-2">
      {guests.map(g => <label key={g.id} className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-4 accent-teal" checked={ids.includes(g.id)}
          disabled={ids.length >= 4 && !ids.includes(g.id)}
          onChange={e => setIds(e.target.checked ? [...ids, g.id] : ids.filter(key => key !== g.id))} />
        {g.role} · {g.name}
      </label>)}
    </div>
    <button className="btn-primary min-h-11" onClick={() => void act({ type: 'farewell', host: host.id, guests: ids })}>
      {host.role === '本人' ? '举办我的告别赛' : '参加' + host.name + '的告别赛'}
    </button>
  </div>
}

function Hosts({ world }: Props) {
  const hosts = farewellHosts(world)
  const [id, select] = useState('')
  const host = hosts.find(h => h.id === id) ?? hosts[0]
  if (!host) return <p>暂无新邀请。老队友挂靴后两季内可以赴约，自己退役后可以举办一场。</p>
  return <>
    <label className="block">告别赛主角
      <select className="input mt-1 min-h-11 w-full" value={host.id} onChange={e => select(e.target.value)}>
        {hosts.map(h => <option key={h.id} value={h.id}>{h.role} · {h.name}</option>)}
      </select>
    </label>
    <Invitation key={host.id} host={host} world={world} />
  </>
}

function Score({ world, game }: Props & { game: FarewellGame }) {
  const v = farewellView(world, game)
  const act = useGameStore(s => s.actOnCareer)
  return <div className="card-soft space-y-2 p-3">
    <p className="font-semibold">{game.season} · {game.host.name}告别赛</p>
    <p className="text-lg font-bold text-teal">老友队 {v.home} – {v.away} 明星队</p>
    {game.guests.length > 0 && <p>到场 · {game.guests.map(p => p.name).join('、')}</p>}
    {v.timeline.map(line => <p key={line}>{line}</p>)}
    {v.options.length ? <>
      <p className="font-semibold">第 {v.minute} 分钟 · {['开场试探', '中场反击', '最后一攻'][game.choices.length]}</p>
      <div className="flex flex-wrap gap-2">{v.options.map(o =>
        <button className="btn-secondary min-h-11" key={o.id}
          onClick={() => void act({ type: 'exhibition', host: game.host.id, step: game.choices.length, id: o.id })}>
          {o.label} · {o.chance}%
        </button>)}</div>
    </> : <p className="font-semibold">终场纪念 · {game.host.name}向四面看台鞠躬致谢。</p>}
  </div>
}

function PastGames({ world, games }: Props & { games: FarewellGame[] }) {
  if (games.length < 2) return null
  return <details><summary className="cursor-pointer py-2">往届告别赛</summary>
    {games.slice(1).map(game => <Score key={game.host.id} world={world} game={game} />)}
  </details>
}

function FixtureList({ world, games, current }: Props & { games: FarewellGame[]; current: boolean }) {
  const busy = useGameStore(s => s.busy)
  const locked = !!world.pendingDayPlan || world.lastMatch?.status === 'live'
  return <fieldset disabled={locked || busy} className="min-w-0 space-y-3 pb-3 text-xs leading-relaxed">
    <p className="text-muted">三次关键选择，独立记录比分，不占用赛程或计入正式战绩。{locked && '正式比赛结束后可继续。'}</p>
    {games[0] && <Score world={world} game={games[0]} />}
    {!current && <Hosts world={world} />}
    <PastGames world={world} games={games} />
  </fieldset>
}

export function Farewell() {
  const [open, toggle] = useState(false)
  const world = useGameStore(s => s.world)
  const games = world?.office?.farewells
  if (!world || !games) return null
  const current = games[0]?.choices.length < 3
  return <section className="card mb-3 px-4 py-2">
    <button className="flex min-h-11 w-full flex-wrap items-center gap-2 text-left" aria-expanded={open}
      onClick={() => toggle(!open)}>
      <Ticket size={16} className="text-gold" />
      <span className="section-title">告别赛</span>
      <span className="ml-auto text-xs text-teal">{current ? '继续比赛' : farewellHosts(world).length + ' 场可参加'}</span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {open && <FixtureList world={world} games={games} current={current} />}
  </section>
}
