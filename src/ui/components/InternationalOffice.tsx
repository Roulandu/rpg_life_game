import { continentalPrize, competitionStage, competitionWeeks, leagueRules } from '../../domain'
import type { CupGame, WorldState } from '../../domain'
import { formatMoney } from '../../lib'
import { foreignOffers, useGameStore } from '../../store'
import { SquadScout } from './SquadScout'
import { LoanOption } from './LoanTerms'
import { AgentAdvice } from './AgentAdvice'
import { PromiseTerms } from './PlayingTime'
import { ContractTerms } from './ContractTerms'
import { OfferFit } from './OfferFit'
import { Card, SectionTitle } from './Card'

type Props = { world: WorldState }

export function InternationalOffers({ world }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const options = foreignOffers(world)
  if (!options.length) return null
  return (
    <section>
      <SectionTitle>海外报价 · {world.week <= 4 ? '夏窗' : '冬窗'}</SectionTitle>
      {options.map(o => (
        <Card key={o.id} className="mb-3 space-y-2 text-xs leading-relaxed">
          <h3 className="text-sm font-semibold">{o.country} · {o.name}</h3>
          <OfferFit fit={o.fit} world={world} expiresWeek={o.expiresWeek} />
          <SquadScout world={world} id={o.clubId} name={o.name} />
          <ContractTerms terms={o} />
          <PromiseTerms role={o.promise} />
          <p>转会费 {formatMoney(o.fee)} · {o.promise} · 周薪 {formatMoney(o.wage)}</p>
          <p className="text-muted">签约后保留已完成的赛果，切换至当地联赛，至 {world.season + 2} 赛季。本窗口不能再次签约。</p>
          <AgentAdvice agent={o.agent} />
          {o.canNegotiate && <button type="button" className="btn-secondary mr-2 min-h-11 px-3"
            onClick={() => void act({ type: 'negotiateAbroad', id: o.id })}>
            {o.rounds ? '海外再谈 · 可能撤回' : '协商海外周薪'}
          </button>}
          <button type="button" className="btn-secondary min-h-11 px-3" onClick={() => void act({ type: 'abroad', id: o.id })}>
            跨国签约 · {o.name}
          </button>
          <div className="border-t border-line-soft pt-1">
            <LoanOption world={world} />
            <button type="button" className="btn-secondary min-h-11 px-3" onClick={() => void act({ type: 'abroad', id: o.loanId })}>
              跨国租借 · {o.name}
            </button>
          </div>
        </Card>
      ))}
    </section>
  )
}

function playoffStage(game: CupGame) {
  if (game.legs) return '半决赛'
  return game.neutral ? '决赛' : '升级附加赛'
}

function GameLine({ game, names, playoff }: { game: CupGame; names: Map<string, string>; playoff?: boolean }) {
  const round = competitionWeeks.continental.indexOf(game.week) + 1
  const stage = playoff ? playoffStage(game) : competitionStage('continental', round)
  const note = game.winner && game.a === game.b ? ' · 决胜 ' + names.get(game.winner) : ''
  return <p className="border-t border-line-soft py-2">
    <span className="block text-muted">{stage}{game.neutral && ' · 中立场'}</span>
    {names.get(game.home)} {game.a}–{game.b} {names.get(game.away)}{note}
    {game.legs && <span className="block text-muted">
      首回合 {game.legs[0][1]}–{game.legs[0][0]} · 次回合 {game.legs[1].join('–')} · 总比分 {game.a}–{game.b}
    </span>}
    {game.extra && <span className="block text-muted">加时进球 {game.extra.join('–')}{game.penalties && ' · 点球 ' + game.penalties.join('–')}</span>}
    {game.minutes !== undefined && <span className="block text-muted">第 {game.week} 周 · 出场 {game.minutes} 分钟 · {game.goals} 球</span>}
  </p>
}

export function TournamentRecord({ world }: Props) {
  const { continental } = leagueRules(world.clubs[world.clubId].countryCode)
  const cup = world.international?.cup
  const games = cup?.games.filter(g => [g.home, g.away].includes(world.clubId)) ?? []
  const names = new Map(cup?.teams.map(t => [t.id, t.name]))
  const playoffs = world.international?.playoffs
  const clubs = new Map(Object.values(world.clubs).map(c => [c.id, c.nameZh]))
  return (
    <section className="mt-4">
      <SectionTitle>洲际杯</SectionTitle>
      <Card className="space-y-2 text-xs leading-relaxed">
        <p>顶级联赛前 {continental} 名与国内杯冠军晋级下届比赛，资格重合只占一席。16 队分四组，主客场双循环，前两名晋级八强。客场和中立场额外消耗 5 点体能。</p>
        <p className="text-muted">小组赛每胜 {formatMoney(continentalPrize(1)!.amount)} · 八强获胜 {formatMoney(continentalPrize(7)!.amount)} · 半决赛获胜 {formatMoney(continentalPrize(8)!.amount)} · 夺冠 {formatMoney(continentalPrize(9)!.amount)}</p>
        {cup && <p className="font-semibold text-accent">{cup.season} 赛季 · {names.has(world.clubId) ? '已入围' : '本队未入围'}</p>}
        {cup?.champion && <p>冠军 · {names.get(cup.champion)}</p>}
        {games.map(g => <GameLine key={g.week} game={g} names={names} />)}
        {cup && <details>
          <summary className="min-h-11 cursor-pointer py-3">查看分组和淘汰赛</summary>
          {['A', 'B', 'C', 'D'].map((group, i) => (
            <div key={group} className="border-t border-line-soft py-1">
              <p className="font-semibold">{group} 组</p>
              {cup.teams.slice(i * 4, i * 4 + 4).map(t => (
                <SquadScout key={t.id} world={world} id={t.id} name={t.name} />
              ))}
            </div>
          ))}
          {cup.games.slice(48).map(g => <GameLine key={g.week + g.home} game={g} names={names} />)}
        </details>}
        {playoffs && <details>
          <summary className="min-h-11 cursor-pointer py-3">上季升级附加赛</summary>
          {playoffs.map(g => <GameLine key={g.home + g.away} game={g} names={clubs} playoff />)}
        </details>}
      </Card>
    </section>
  )
}
