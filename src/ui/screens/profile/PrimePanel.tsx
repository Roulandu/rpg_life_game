import { inheritedLesson, primePaths, signatureStage, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

export function PrimePanel({ world }: { world: WorldState }) {
  const busy = useGameStore(s => s.busy)
  const act = useGameStore(s => s.actOnCareer)
  const locked = busy || !!world.pendingDayPlan || world.lastMatch?.status === 'live'
  const lesson = inheritedLesson(world)
  if (world.retired) return <FinalChapter world={world} />
  const study = lesson && <button className="btn-secondary mb-3 min-h-11 w-full" disabled={locked}
    onClick={() => void act({ type: 'studyLegacy' })}>
    跟随{lesson.mentor}复盘 · {lesson.move.nameZh}修炼 +1 格
  </button>
  const paths = primePaths(world)
  if (!paths.length) return study
  const chosen = world.office?.prime?.find(r => r.season === world.season)
  const d = world.office?.signature?.design
  return <section aria-label="巅峰挑战" className="card mb-3 space-y-3 p-4">
    {study}
    <h3 className="section-title">巅峰挑战 · {world.season}</h3>
    <p className="text-xs text-muted">每季选择一项已达成的目标，领取 12 经验。老将完成换位或授徒，本次休赛期体能属性衰退减少四分之一。</p>
    <div className="grid gap-2 sm:grid-cols-2">
      {paths.map(row => <button key={row.id} disabled={locked || !!chosen || !row.done}
        onClick={() => void act({ type: 'prime', route: row.id })}
        className="min-h-11 rounded-xl border border-accent bg-accent/10 p-3 text-left disabled:border-line disabled:bg-card-2">
        <strong className="text-sm">{row.name} {row.id === chosen?.route ? '· 已领取' : row.done && !chosen ? '· 领取' : ''}</strong>
        <span className="mt-1 block text-xs text-muted">{row.detail}</span>
      </button>)}
    </div>
    <a href="#/moves" className="flex min-h-11 items-center text-sm font-semibold text-accent">
      {d ? d.name + ' · 进化 ' + signatureStage(world.players[world.playerId], d) + '/2 · 实战成功 ' + d.successes + ' 次' : '组合两招，创造招牌绝技'} →
    </a>
  </section>
}

function FinalChapter({ world }: { world: WorldState }) {
  const years = world.seasonSummaries.length
  const awards = world.seasonSummaries.flatMap(y => y.awards).length
  const games = world.office?.farewells ?? []
  const ended = games.filter(g => g.choices.length === 3).length
  return <section className="card mb-3 space-y-2 p-4 text-sm" aria-label="退役回顾">
    <h3 className="section-title">挂靴之后 · {years} 季 · {awards} 项荣誉</h3>
    <p>已完成 {ended} 场告别赛。下方可回看传奇墙、确认封号资格，再决定退役去向并创建独立传承档。</p>
    <a className="flex min-h-11 items-center font-semibold text-accent" href="#/timeline">回看生涯故事 →</a>
  </section>
}
