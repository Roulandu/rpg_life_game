import { internationalWeeks, nationalTiers, nationalRules, nationalTierFor, POSITION_LABELS } from '../../domain'
import type { WorldState } from '../../domain'
import { WorldCupPanel } from './WorldCup'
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
      <WorldCupPanel world={world} />
      <TalentPool world={world} />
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

function TalentPool({ world }: { world: WorldState }) {
  const pool = world.international?.pool
  const tier = nationalTierFor(world.players[world.playerId].age)
  const rule = nationalRules[tier]
  if (!pool || pool.season !== world.season || pool.tier !== tier) {
    return <p className="mb-2 text-xs">{tier} · {rule.event} · 首次入选后可查看本季候选名单</p>
  }
  return (
    <details className="mb-2 border-b border-line-soft">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">{tier} 人才池 · {pool.players.length} 人</summary>
      <div className="grid grid-cols-2 gap-2 pb-3">
        {pool.players.map(p => (
          <div key={p.id} className="text-xs">
            <p>{p.nameZh}</p>
            <span className="text-muted">{POSITION_LABELS[p.position]} · {p.age} 岁</span>
          </div>
        ))}
      </div>
    </details>
  )
}

function windowStatus(world: WorldState, week: number) {
  const record = world.international!
  const result = record.matches.find(m => m.season === world.season && m.week === week)
  if (result) return result.tier + ' ' + result.scored + '–' + result.conceded + ' ' + result.opponent
  if (record.live?.tier && world.week === week) return record.live.tier + ' · 对阵' + record.live.opponent.name
  if (week < world.week || (week === world.week && world.day > 3)) return '未出赛'
  return '待选拔'
}

function readiness(world: WorldState, minimum: number) {
  const user = world.players[world.playerId]
  if (user.injury) return '伤病恢复前无法入选'
  if (user.fitness < minimum) return '体能不足 ' + minimum + '，建议安排恢复训练'
  return '比赛日体能至少 ' + minimum + '，教练还会考察近期表现'
}

export function NationalCalendar({ world }: { world: WorldState }) {
  if (!world.international || world.international.start > world.season) return null
  const tier = nationalTierFor(world.players[world.playerId].age)
  return (
    <Card className="mb-3">
      <h3 className="mb-2 text-sm font-semibold">国际比赛日 · {nationalRules[tier].event}</h3>
      <WorldCupPanel world={world} />
      <p className="mb-2 text-xs text-muted">{readiness(world, nationalRules[tier].fitness)}</p>
      <div className="grid gap-1 text-xs leading-relaxed sm:grid-cols-2">
        {internationalWeeks.map(week => <p key={week}>第 {week} 周周三 · {windowStatus(world, week)}</p>)}
      </div>
    </Card>
  )
}
