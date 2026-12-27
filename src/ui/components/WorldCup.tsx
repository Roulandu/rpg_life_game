import { useState } from 'react'
import { cupGroups, cupQualified, cupWeeks, nationOf, nextWorldCup, worldStage } from '../../domain'
import type { WorldCup, WorldGame, WorldState } from '../../domain'

function Game({ game: g }: { game: WorldGame }) {
  return <li className="border-t border-line-soft py-2">
    <div className="text-muted">第 {g.week} 周 · {worldStage(g.week)}{g.played ? ' · 已出场' : ''}</div>
    <p>{nationOf(g.home)} {g.score?.join('–') ?? '对阵'} {nationOf(g.away)}</p>
    {g.extra && <p>加时 {g.extra.join('–')}{g.penalties && ' · 点球 ' + g.penalties.join('–')}</p>}
    {g.winner && <strong className="text-teal">胜者 · {nationOf(g.winner)}</strong>}
  </li>
}

function Standings({ cup }: { cup: WorldCup }) {
  const qualified = cupQualified(cup)
  return <div className="space-y-3">
    {cupGroups(cup).map((rows, i) => <div key={i} className="card-soft p-2">
      <strong>{'ABC'[i]} 组</strong>
      <div className="text-right text-muted">场次 / 净胜 / 进球 / 积分</div>
      {rows.map(r => <div key={r.code} className="flex justify-between py-1">
        <span>{nationOf(r.code)} {qualified.includes(r.code) && <b className="text-teal">晋级</b>}</span>
        <span className="tabular-nums">{r.played}　{r.diff}　{r.goals}　<b>{r.points}</b></span>
      </div>)}
    </div>)}
  </div>
}

function Edition({ cup, country }: { cup: WorldCup; country: string }) {
  const champ = cup.games[36]?.winner
  const games = cup.games.slice(0, 30)
  const own = games.filter(g => nationOf(g.home) === country || nationOf(g.away) === country)
  return <div className="space-y-3">
    {champ && <strong className="text-gold">世界冠军 · {nationOf(champ)}</strong>}
    {cup.games.length > 30 && <ol>{cup.games.slice(30).reverse().map(g => <Game key={g.id} game={g} />)}</ol>}
    <p>每组前两名和成绩最好的两个第三名进入八强。同分依次比较净胜球、进球和国家代码。</p>
    <Standings cup={cup} />
    <p className="font-bold">{country} · 资格赛</p>
    <ol>{own.map(g => <Game key={g.id} game={g} />)}</ol>
    <details><summary className="min-h-11 cursor-pointer py-3">全部资格赛</summary>
      <ol>{games.map(g => <Game key={g.id} game={g} />)}</ol>
    </details>
  </div>
}

export function WorldCupPanel({ world }: { world: WorldState }) {
  const history = world.office?.worldCups ?? []
  const [selected, choose] = useState(0)
  const cup = history.find(c => c.season === selected) ?? history[0]
  const next = nextWorldCup(world.season)
  return <details className="mt-2 text-xs leading-relaxed">
    <summary className="min-h-11 cursor-pointer py-3 font-bold text-teal">{cup?.season ?? next} 世界大赛</summary>
    <p>每四季一届。成年队按状态征召，比赛安排在第 {cupWeeks.join('、')} 周。优先周三，遇联赛冲突顺延至周六等空闲日。</p>
    {next !== cup?.season && <p>下届 · {next} 赛季</p>}
    {cup && <>
      <select aria-label="世界大赛届次" className="my-2 min-h-11 w-full rounded-xl border border-line bg-transparent px-2"
        value={cup.season} onChange={e => choose(Number(e.target.value))}>
        {history.map(c => <option key={c.season} value={c.season}>{c.season} 赛季</option>)}
      </select>
      <Edition key={cup.season} cup={cup} country={world.players[world.playerId].nationality} />
    </>}
  </details>
}

export function WorldCupResult({ world, fixture }: { world: WorldState; fixture: string }) {
  const game = world.office?.worldCups?.[0]?.games.find(g => g.id === fixture)
  if (!game?.winner) return null
  const reverse = nationOf(game.away) === world.players[world.playerId].nationality
  const result = (pair: number[]) => (reverse ? [...pair].reverse() : pair).join('–')
  const parts = []
  if (game.extra) parts.push('加时 ' + result(game.extra))
  if (game.penalties) parts.push('点球 ' + result(game.penalties))
  parts.push(nationOf(game.winner) + (game.week === 35 ? '夺冠' : '晋级'))
  return <p className="mb-4 text-center text-sm font-bold text-teal">{parts.join(' · ')}</p>
}
