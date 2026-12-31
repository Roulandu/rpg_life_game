import {defenseCredit,type KeyMoment} from '../../../domain'

export function DefenseLedger({moments}:{moments:KeyMoment[]}) {
  const rows=moments.flatMap(m=>{
    const credit=defenseCredit(m)
    return credit && ['duel','save'].includes(m.kind)
      ? [{...credit,recovered:!credit.won && !!m.outcome?.success,id:m.id,minute:m.minute,kind:m.kind}] : []
  })
  if (!rows.length) return null
  const passes=rows.filter(r=>r.outlet!=null)
  const label=rows.every(r=>r.kind==='save')?'扑救':'防守'
  return <section aria-label="防守与出球" className="my-2 border-l-4 border-teal bg-slate-950 p-3 text-white">
    <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
      <span className="text-lime-200">全场{label}成功 {rows.filter(r=>r.won).length}/{rows.length}</span>
      {!!passes.length && <span>出球成功 {passes.filter(r=>r.outlet).length}/{passes.length}</span>}
    </div>
    {rows.map(r=><div key={r.id} className="mt-1 flex gap-2 text-xs">
      <b className="w-8 tabular-nums">{r.minute}′</b>
      <span>{r.won ? (r.kind==='save'?'扑救成功':'拦截成功') : '未能拦住'}</span>
      {r.recovered && <span className="text-lime-200">→ 补救成功</span>}
      {r.outlet!=null && <span className={r.outlet?'text-lime-200':'text-orange-300'}>→ {r.outlet?'找到队友':'出球丢失'}</span>}
    </div>)}
  </section>
}
