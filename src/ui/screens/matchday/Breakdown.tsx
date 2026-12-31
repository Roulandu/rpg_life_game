import { useState } from 'react'
import { sequenceView, type KeyMoment } from '../../../domain'

type Props = { moment: KeyMoment; renderStep: (m:KeyMoment) => React.ReactNode }

function upTo(m: KeyMoment, n: number) {
  if (!m.sequence || n >= m.sequence.length) return m
  return { ...m, outcome:undefined, sequence:m.sequence.slice(0,n) }
}

function steps(m: KeyMoment) {
  return m.sequence?.map((input,i) => {
    const step = upTo(m,i+1)
    const view = sequenceView(step)
    const before = sequenceView(upTo(m,i))
    const choice = before?.options.find(o => o.id === input.split('@')[0])
    return { step, label:choice?.labelZh, last:view?.last, n:i+1 }
  })
}

export function Breakdown({ moment, renderStep }: Props) {
  const [selected, select] = useState<number>()
  const run = steps(moment)
  if (!run || run.length < 2 || !run.every(s=>s.last && s.label)) return renderStep(moment)
  const current = run.find(s=>s.n===selected) ?? run.at(-1)!
  return <section className="step-replay" aria-label="逐步回放">
    <div className="flex gap-1" role="group" aria-label="回放步骤">
      {run.map(s=><button key={s.n} type="button" onClick={()=>select(s.n)}
        aria-pressed={current.n===s.n} aria-label={'第 '+s.n+' 步 · '+s.label}
        className="min-h-11 min-w-0 flex-1 rounded-lg border border-line px-1 text-xs font-bold aria-pressed:bg-slate-900 aria-pressed:text-white">
        <span className="block text-[10px]">{s.n}　{s.last!.success ? '成功' : '失手'}</span>
        <span className="block truncate">{s.label?.replace(/^.* · /,'')}</span>
      </button>)}
    </div>
    <div key={current.n}>{renderStep(current.step)}</div>
    <p className="mb-2 text-xs font-semibold leading-5" aria-live="polite">{current.last!.line}</p>
  </section>
}
