import { useState } from 'react'
import { audition, positionGroup, type WorldState } from '../../../domain'
import { selectionAdvice, useGameStore } from '../../../store'
import { Athlete } from './DuelPlayers'
import { useKit } from './ReadPlay'

type Tasks = NonNullable<ReturnType<typeof audition>>
type Task = Tasks[number]
const lanes = [85, 250, 415]
const names = ['左路', '中路', '右路']

function DrillField({ task, defending, choice }: { task: Task; defending: boolean; choice?: number }) {
  const kit = useKit()
  const rival = !defending
  return <svg viewBox="0 0 500 255" className="w-full rounded-xl" role="img" aria-label="三路跑位图">
    <rect width="500" height="255" fill="#13584c" />
    <path d="M0 50H500M0 152H500" stroke="#32bd77" opacity=".16" strokeWidth="53" />
    <path d="M166 0V255M333 0V255M0 233H500M88 0L60 93H440L412 0" fill="none" stroke="#b7eede" strokeDasharray="6 4" />
    {lanes.map((x, i) => <g key={i}>
      <path d={'M250 227L' + x + ' 68'} stroke="#fffa" strokeDasharray="4 6" strokeWidth="2"/>
      <g>
        <Athlete pose={{ x, y: 86, angle: 12 * task.side, stride: .65, kick: 0, shirt: i + 7, color: kit.color, rival: defending }} />
      </g>
      <text x={x} y="22" fill="white" fontWeight="bold" fontSize="17" textAnchor="middle">{names[i]}</text>
    </g>)}
    {[task.mark, task.cover].map((i, j) =>
      <g key={i} className="drill-mark">
        <Athlete pose={{ x: lanes[i] + (250 - lanes[i]) * .34, y: 148 + j * 12, stride: .9,
          angle: task.side * 10, kick: 0, shirt: 4 + j, color: kit.color, rival }} />
      </g>)}
    <Athlete pose={{ x: 250, y: 230, angle: -7, stride: .75, kick: .35, shirt: kit.number, color: kit.color, rival: false }} />
    <circle cx="272" cy="224" r="8" fill="#fff" stroke="#091e2b" strokeWidth="2"/>
    {choice != null && <path d={'M250 220L' + lanes[task.open] + ' 60'} stroke="#ddff34" strokeWidth="7"/>}
  </svg>
}

function Exercise({ tasks, defending, match }: { tasks: Tasks; defending: boolean; match: string }) {
  const [reads, set] = useState<number[]>([])
  const [index, step] = useState(0)
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const score = reads.filter((r, i) => tasks[i].open === r).length
  const task = tasks[index]
  const chosen = reads[index]
  function next() {
    if (index === 2) set([])
    step((index + 1) % 3)
  }
  const finish = index === 2 && score >= 2
  return <div className="mt-2 space-y-2">
    <p className="flex justify-between font-bold"><span>第 {index + 1} 球 · {defending ? '补上没人盯的对手' : '传给无人盯防的队友'}</span><span>答对 {score} 球</span></p>
    <DrillField key={index} defending={defending} task={task} choice={chosen} />
    {chosen == null ? <div className="grid grid-cols-3 gap-2">{names.map((name, i) =>
      <button key={i} className="btn-secondary min-h-12" onClick={() => set([...reads, i])}>{name}</button>
    )}</div> : <>
      <p>{chosen === task.open ? '判断正确。' : '这边有人盯。'}空当在{names[task.open]}。</p>
      <button className="btn-primary w-full" disabled={busy}
        onClick={finish ? () => void act({ type: 'earnMinutes', match, reads }) : next}>
        {finish ? '通过加试 · 争取下场轮换' : index === 2 ? '再练一组' : '下一球'}</button></>}
  </div>
}

function eligible(w: WorldState) {
  return w.office?.pitch?.trial && !w.retired && !w.players[w.playerId].injury
}

export function RotationDrill({ world: w }: { world: WorldState }) {
  const [started, start] = useState(false)
  const latest = w.office?.pitch?.memories[0]
  if (!eligible(w) || !latest || latest.club !== w.clubId) return null
  const advice = selectionAdvice(w)
  if (latest.rotation || advice.role === '轮换机会') return <div className="my-2 rounded-xl bg-teal/10 p-3 text-sm">
    <strong className="text-accent">下场已获轮换机会</strong>
    <p>开球前保持健康、体能至少 45。若未首发，将替补出场 15–30 分钟。</p>
  </div>
  const tasks = audition(w)
  if (!tasks || advice.score >= -9) return null
  const defense = ['DEF', 'GK'].includes(positionGroup(w.players[w.playerId].position))
  return <section className="my-2 rounded-xl border border-teal/40 bg-card p-3 text-sm">
    <p className="font-bold">教练的三球加试 · 先加试，再推进</p>
    <p className="mb-2 text-xs leading-5 text-muted">读对两次空当，下场健康且体能达到 45 就有轮换时间。可以重练。</p>
    {started ? <Exercise key={latest.match} tasks={tasks} match={latest.match} defending={defense} /> :
      <button type="button" className="btn-primary w-full" onClick={() => start(true)}>参加加试 · 争取出场</button>}
  </section>
}
