import { useState } from 'react'
import { ChevronDown, Sparkles } from 'lucide-react'
import { signatureStage, displayName, moveById, moveLevelOf, signatureMoves, signatureName, signaturePupils } from '../../../domain'
import type { Signature, WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

type Props = { world: WorldState; locked: boolean }
type Attempt = Signature['recent'][number]

function Create({ world, locked }: Props) {
  const player = world.players[world.playerId]
  const moves = signatureMoves(player)
  const [name, setName] = useState('')
  const [a, chooseA] = useState(moves[0]?.id)
  const [b, chooseB] = useState(moves[1]?.id)
  const act = useGameStore(s => s.actOnCareer)
  if (locked) return <p>比赛中或退役后无法创招。</p>
  if (moves.length < 2) return <p>学会两招后可以组合命名。当前已学 {moves.length} 招，修炼中的 0 级招式暂不可用。</p>
  const level = Math.min(moveLevelOf(player, a), moveLevelOf(player, b))
  return <>
    <p>每段生涯只能创招一次。使用任一招的对应选项时，按较低等级加 {level} 个百分点，受原成功率上限约束。两招同时命中也只加一次。</p>
    <div className="grid grid-cols-2 gap-2">
      {['第一招', '第二招'].map((label, i) => <label key={label} className="min-w-0">{label}
        <select className="mt-1 min-h-11 w-full rounded-xl border border-line bg-card px-2" value={i ? b : a}
          onChange={e => (i ? chooseB : chooseA)(e.target.value)}>
          {moves.map(m => <option key={m.id} value={m.id}>{m.nameZh}</option>)}
        </select>
      </label>)}
    </div>
    <label className="block">招牌名称
      <input className="mt-1 min-h-11 w-full rounded-xl border border-line bg-card px-3"
        placeholder="2–12 个文字或数字" value={name} onChange={e => setName(e.target.value)} />
    </label>
    {a === b && <p className="text-warn">请选择两招不同的绝技。</p>}
    {name && !signatureName(name) && <p className="text-warn">请用 2–12 个文字或数字，避开已有绝技名称。</p>}
    <button className="btn-primary min-h-11" disabled={a === b || !signatureName(name)}
      onClick={() => void act({ type: 'designSignature', name, first: a, second: b })}>确定创招</button>
  </>
}

function describe(a: Attempt) {
  return a.season + ' 第 ' + a.week + ' 周 · ' + a.minute + '′ · ' + (a.goal ? '进球' : a.success ? '成功' : '未成')
}

function RecordBook({ d }: { d: Signature }) {
  return <>
    <p className="font-semibold">{moveById(d.first)?.nameZh} × {moveById(d.second)?.nameZh} · {d.season} 第 {d.week} 周创招</p>
    <p className="text-teal">使用 {d.uses} 次 · 成功 {d.successes} 次 · 进球 {d.goals} 个</p>
    {d.debut && <p>首秀 · {describe(d.debut)}</p>}
    {d.breakthrough && <p>首次成功 · {describe(d.breakthrough)}</p>}
    {d.recent.length > 0 && <details><summary className="cursor-pointer py-2">最近 {d.recent.length} 次尝试</summary>
      {d.recent.map((a, i) => <p key={i}>{describe(a)}</p>)}
    </details>}
    {d.students.map(s => <p key={s.id}>{s.season} 第 {s.week} 周 · 传给{ s.name }</p>)}
  </>
}

function Teach({ world, d }: { world: WorldState; d: Signature }) {
  const act = useGameStore(s => s.actOnCareer)
  const pupils = signaturePupils(world)
  if (!d.breakthrough) return <p>在比赛中首次成功后，就能把两招传给年轻队友。</p>
  if (d.students.some(p => p.season === world.season)) return <p>本赛季已传授，下赛季可以再收一名学生。</p>
  return <>
    <p>每季传授一次。队友需比你年轻、至多 23 岁、位置适合两招且尚未全部学会。传授后两招至少达到 Ⅰ 级。</p>
    <div className="flex flex-wrap gap-2">
      {!pupils.length && <span className="text-muted">队里暂时没有合适的新学生。</span>}
      {pupils.map(p => <button className="btn-secondary min-h-11" key={p.id}
        onClick={() => void act({ type: 'teachSignature', id: p.id })}>传给{displayName(p)} · {p.age} 岁</button>)}
    </div>
  </>
}

export function SignatureCard({ world, locked }: Props) {
  const [open, toggle] = useState(false)
  const d = world.office?.signature?.design
  return <section className="card mb-3 px-4 py-2">
    <button className="flex min-h-11 w-full flex-wrap items-center gap-2 text-left" aria-expanded={open}
      onClick={() => toggle(!open)}>
      <Sparkles size={16} className="text-gold" />
      <span className="section-title">招牌绝技</span>
      <span className="ml-auto text-xs text-teal">{d?.name ?? '组合创招'}</span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {open && <div className="space-y-2 pb-3 text-xs leading-relaxed">
      {d && <p>招牌进化 {signatureStage(world.players[world.playerId], d)}/2 · 综合 85 起，实战成功 12 次进一阶，
        成功 40 次并授徒再进一阶。每阶对位成功率多 1 个百分点，连续攻防强度最高 6。</p>}
      {d ? <><RecordBook d={d} />{!locked && <Teach world={world} d={d} />}</> : <Create world={world} locked={locked} />}
    </div>}
  </section>
}
