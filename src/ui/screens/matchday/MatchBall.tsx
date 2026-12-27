import { CircleDot } from 'lucide-react'
import { gameCaption, type MatchReport, type WorldState } from '../../../domain'
import { MatchBallDetail } from '../profile/MatchBallDetail'

export function MatchBallAward({ world, match }: { world: WorldState; match: MatchReport }) {
  const id = match.season + ':' + match.fixtureId
  const ball = world.office?.matchBalls?.find(b => b.game.id === id)
  if (!ball) return null
  return <section className="card-soft mb-4 space-y-2 p-3 text-sm">
    <strong className="flex items-center gap-2 text-teal">
      <CircleDot size={18} />帽子戏法 · 单场 {ball.goals.length} 球
    </strong>
    <p>{gameCaption(ball.game)}</p>
    <p className="text-xs text-muted">本场比赛用球已收入荣誉室，逐球比分以己方在前。</p>
    <MatchBallDetail ball={ball} />
  </section>
}
