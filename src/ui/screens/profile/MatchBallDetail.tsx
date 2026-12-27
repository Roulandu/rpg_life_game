import type { MatchBall } from '../../../domain'

export function MatchBallDetail({ ball }: { ball: MatchBall }) {
  return <details className="mt-1">
    <summary className="cursor-pointer py-3 font-bold text-teal">回看 {ball.goals.length} 粒进球</summary>
    <ol className="space-y-3 border-l-2 border-teal pl-3 text-xs leading-relaxed">
      {ball.goals.map(g => <li key={g.scored}>
        <strong className="text-teal">{g.minute}′ · {g.scored}–{g.conceded}</strong>
        <p>{g.play}</p>
        {g.assist && <p className="text-muted">助攻 · {g.assist}</p>}
      </li>)}
    </ol>
  </details>
}
