import { challenges } from '../../domain'
import type { ChallengeId, WorldState } from '../../domain'

type Choice = ChallengeId | ''
type Props = { value: Choice; onChange: (value: Choice) => void }

export function ChallengeSelect({ value, onChange }: Props) {
  return <section className="card space-y-2 p-4">
    <label htmlFor="career-mode" className="text-sm font-bold">生涯模式</label>
    <select id="career-mode" className="input w-full" value={value}
      onChange={e => onChange(e.target.value as Choice)}>
      <option value="">普通生涯</option>
      {Object.entries(challenges).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
    </select>
    {value && <>
      <p className="text-sm leading-relaxed text-teal">{challenges[value][1]}</p>
      <p className="text-xs text-dim">剧本已锁定指定条件。下方预览为基础属性，开局会按剧本和阵容调整。</p>
    </>}
  </section>
}

export function ChallengeCard({ world }: { world: WorldState }) {
  const c = world.office?.challenges?.current
  if (!c) return null
  const [name, goal] = challenges[c.id]
  const state = { active: '挑战中', won: '挑战成功', lost: '挑战未达成' }[c.status]
  return <section className="card my-3 space-y-2 p-4" aria-label="剧本进度">
    <div className="flex flex-wrap items-center justify-between gap-1">
      <h2 className="font-bold">{name}</h2>
      <span className="text-xs font-bold text-teal">{state}</span>
    </div>
    <p className="text-sm leading-relaxed">{goal}</p>
    <p className="text-sm font-medium text-teal">{c.progress}</p>
    {c.finished && <p className="text-xs text-dim">{c.finished} 赛季已结算 · {world.retired ? '生涯结束' : '可以继续生涯'}</p>}
  </section>
}
