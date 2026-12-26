import { competitionStage } from '../../domain'
import type { Fixture, WorldState } from '../../domain'

export function CupResult({ world, fixture }: { world: WorldState; fixture?: Fixture }) {
  if (!fixture || !fixture.competitionId.startsWith('cup:')) return null
  const result = fixture.decider
  const extra = result?.extra
  const label = competitionStage(fixture.competitionId, fixture.round)
  return (
    <span className="block text-xs leading-relaxed text-accent">
      国内杯 · {label}{fixture.neutral && ' · 中立场'}
      {extra && ` · 加时后 ${fixture.homeGoals! + extra[0]}–${fixture.awayGoals! + extra[1]}`}
      {result?.penalties && ' · 点球 ' + result.penalties.join('–')}
      {result && ' · ' + world.clubs[result.winnerId].nameZh + (fixture.round === 6 ? '夺冠' : '晋级')}
    </span>
  )
}
