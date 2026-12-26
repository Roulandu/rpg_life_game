import type { Fixture, WorldState } from '../../domain'

export function CupResult({ world, fixture }: { world: WorldState; fixture?: Fixture }) {
  if (!fixture || !fixture.competitionId.startsWith('cup:')) return null
  const result = fixture.decider
  const extra = result?.extra
  const label = ['资格赛', '32 强', '16 强', '八强', '半决赛', '决赛'][fixture.round - 1]
  return (
    <span className="block text-xs leading-relaxed text-accent">
      国内杯 · {label}
      {extra && ` · 加时后 ${fixture.homeGoals! + extra[0]}–${fixture.awayGoals! + extra[1]}`}
      {result?.penalties && ' · 点球 ' + result.penalties.join('–')}
      {result && ' · ' + world.clubs[result.winnerId].nameZh + (fixture.round === 6 ? '夺冠' : '晋级')}
    </span>
  )
}
