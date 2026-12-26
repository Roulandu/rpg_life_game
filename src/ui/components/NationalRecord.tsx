import { internationalWeeks, nationalTiers } from '../../domain'
import type { WorldState } from '../../domain'
import { Card, SectionTitle } from './Card'

export function NationalRecord({ world }: { world: WorldState }) {
  const record = world.international
  if (!record) return null
  const country = world.players[world.playerId].nationality
  const eligible = record.start <= world.season
  return <section className="mt-4">
    <SectionTitle>国家队档案 · {country}</SectionTitle>
    <Card>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        {eligible ? '第 ' + internationalWeeks.join('、') + ' 周周三为国际比赛日。选拔参考年龄、能力、状态、体能和联赛表现。'
          : '下赛季开始接受国家队征召。'}
      </p>
      {nationalTiers.map(tier => {
        const games = record.matches.filter(m => m.tier === tier)
        const goals = games.reduce((n, m) => n + m.goals, 0)
        const assists = games.reduce((n, m) => n + m.assists, 0)
        return <p key={tier} className="flex justify-between py-1 text-sm">
          <span>{tier}</span><span>{games.length} 场 · {goals} 球 · {assists} 助攻</span>
        </p>
      })}
      {record.matches.slice(0, 4).map(m => (
        <p key={m.season + '-' + m.week} className="mt-2 border-t border-line-soft pt-2 text-xs leading-relaxed">
          {m.season} 第 {m.week} 周 · {m.tier} {m.scored}–{m.conceded} {m.opponent} · {m.minutes} 分钟
        </p>
      ))}
      <details>
        <summary className="min-h-11 cursor-pointer py-3 text-sm">国际比赛回顾 · 最近 8 场</summary>
        {record.recent?.map(r => <details key={r.title} className="text-xs">
          <summary className="min-h-11 cursor-pointer py-3">{r.title}</summary>
          {r.lines.map((line, i) => <p key={i} className="mb-2 text-muted">{line}</p>)}
        </details>)}
        {!record.recent?.length && <p className="text-xs text-muted">完成国家队或洲际杯比赛后可查看关键时刻。</p>}
      </details>
    </Card>
  </section>
}
