import { useState } from 'react'
import { sequenceView, type KeyMoment } from '../../../domain'
import { SequenceChoices } from './SequenceChoices'
import { DuelReplay } from './DuelReplay'

export function outletFork(m: KeyMoment) {
  if (!m.sequence?.length || !m.duel?.field || !['DEF', 'GK'].includes(m.duel.field.role)) return
  const index = m.sequence.findIndex(s => /:(launch|reset|punt|throw)(@|$)/.test(s))
  if (index < 1) return
  const fork = { ...m, sequence: m.sequence.slice(0, index), outcome: undefined }
  if (sequenceView(fork)?.stage !== 'counter') return
  return fork
}

export function RetryOutlet({ moment }: { moment: KeyMoment }) {
  const [open, show] = useState(false)
  const [input, choose] = useState('')
  const fork = outletFork(moment)
  if (!fork) return null
  const alternative = { ...fork, sequence: [...fork.sequence, input] }
  const view = sequenceView(alternative)
  const last = view?.last
  const miss = !sequenceView(moment)?.last?.success
  return <section className="mb-3 rounded-xl border border-line p-2 text-sm">
    <p className="mb-2 font-bold">{moment.minute}′ 已截住来球 · {miss ? '下一脚丢了球权' : '接下来还可以怎样处理？'}</p>
    {!open && <button className="btn-primary w-full" type="button" onClick={() => show(true)}>从断球后重练</button>}
    {open && !last && <SequenceChoices practice acting={false} moment={fork} choose={(_, id) => choose(id)} />}
    {last && <><DuelReplay moment={alternative}/><p className="font-bold">练习结果 · {last.line}</p>
      <button className="btn-secondary mt-2 w-full" onClick={() => choose('')}>再试另一条线路</button></>}
    {open && <p className="mt-2 text-xs text-muted">录像练习 · 正式比分和评分保持不变</p>}
  </section>
}
