import {shotLabel,wonSecond} from './TargetShot'
import {keeperGrade,defenseCredit,type KeyMoment} from '../../../domain'

function category(kind:string) {
  if(kind==='headerDuel')return '防空'
  if(kind==='clearance')return '解围'
  return kind==='save'?'扑救':'拦截'
}

function Counts({rows}:{rows:{kind:string;won:boolean;recovered:boolean;tried:boolean}[]}){
  const labels=[...new Set(rows.map(r=>category(r.kind)))]
  const lost=rows.filter(r=>r.tried)
  return <div className="mt-1 flex flex-wrap gap-x-3 text-xs font-bold">
    {labels.map(label=>{
      const actions=rows.filter(r=>category(r.kind)===label)
      return <span key={label}>{label} {actions.filter(r=>r.won).length}/{actions.length}</span>
    })}
    {!!lost.length && <span>失位后补救 {lost.filter(r=>r.recovered).length}/{lost.length}</span>}
  </div>
}

function summarize(m:KeyMoment,grades:Map<KeyMoment,number>){
  const credit=defenseCredit(m)
  if(!credit || !m.outcome)return []
  const tried=!credit.won && !!m.sequence?.some(s=>/^seq:2:(recover|press)(@|$)/.test(s))
  const delta=grades.get(m)??(credit.delta+m.outcome.ratingDelta)
  const recovered=tried && wonSecond(m)
  const shot=shotLabel(m,credit.won,recovered)
  return [{...credit,tried,recovered,shot,id:m.id,minute:m.minute,kind:m.kind,
    change:(delta>0?'+':'')+delta.toFixed(1)}]
}

export function DefenseLedger({moments}:{moments:KeyMoment[]}) {
  const grades=keeperGrade(moments)
  const rows=moments.flatMap(m=>summarize(m,grades))
  if (!rows.length) return null
  const passes=rows.filter(r=>r.outlet!=null)
  const label=rows.every(r=>r.kind==='save')?'扑救':'防守'
  return <section aria-label="防守与出球" className="my-2 border-l-4 border-teal bg-slate-950 p-3 text-white">
    <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
      <span className="text-lime-200">全场{label}成功 {rows.filter(r=>r.won).length}/{rows.length}</span>
      {!!passes.length && <span>出球成功 {passes.filter(r=>r.outlet).length}/{passes.length}</span>}
    </div>
    <Counts rows={rows}/>
    {grades.size>0 && <p className="mt-2 text-xs">首防成功 +0.3，失位 −0.2，补救成功抵消失位。出球成功 +0.1，丢失 −0.1。</p>}
    <p className="my-1 text-xs text-slate-300">回合评分变化 · 位置贡献与总分上限另计</p>
    {rows.map(r=><div key={r.id} className="mt-1 flex gap-2 text-xs">
      <b className="w-8 tabular-nums">{r.minute}′</b>
      <span>{r.shot??(category(r.kind)+(r.won ? '成功' : '未成'))}</span>
      {r.recovered && <span className="text-lime-200">→ 补救成功</span>}
      {r.outlet!=null && <span className={r.outlet?'text-lime-200':'text-orange-300'}>→ {r.outlet?'找到队友':'出球丢失'}</span>}
      <span className="ml-auto tabular-nums">{r.change}</span>
    </div>)}
  </section>
}
