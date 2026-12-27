import { ArrowRight } from 'lucide-react'
import { sequenceView, type KeyMoment } from '../../../domain'

export function SequenceChoices({ moment, acting, choose }: {
  moment: KeyMoment
  acting: boolean
  choose: (momentId: string, optionId: string) => void
}) {
  const view = sequenceView(moment)
  if (!view?.options.length) return null
  return (
    <section className="mt-3 rounded-xl border border-teal/30 bg-teal/5 p-2.5" aria-label="连续攻防">
      <div className="flex items-center justify-between text-xs font-semibold text-teal">
        <span>连续攻防</span>
        <span>{view.step === 1 ? '2–4 步' : '第 ' + view.step + ' 步'}</span>
      </div>
      <div aria-live="polite">
        {view.history.length > 0 && (
          <p className="mt-1 text-[11px] text-muted">{view.history.join(' → ')}</p>
        )}
        <p className="mt-1 text-xs leading-relaxed text-text">{view.prompt}</p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {view.options.map(o => (
          <button
            type="button" key={o.id} disabled={acting} onClick={() => choose(moment.id, o.id)}
            className="min-h-11 rounded-lg border border-teal/30 bg-card p-2 text-left disabled:opacity-60"
          >
            <span className="flex items-center justify-between text-xs font-semibold text-text">
              {o.labelZh}<ArrowRight size={13} className="text-teal" />
            </span>
            <span className="mt-1 block text-[11px] text-teal">{Math.round(o.successChance * 100)}% · {o.descriptionZh.split(' / ')[0]}</span>
            {o.successBasisZh && <span className="mt-1 block text-[11px] text-muted">{o.successBasisZh}</span>}
          </button>
        ))}
      </div>
    </section>
  )
}
