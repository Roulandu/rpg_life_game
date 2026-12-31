import {actionFamily,sequenceView,type KeyMoment} from '../../../domain'

export function TrialNote({moment}:{moment:KeyMoment}){
  if(!moment.id.startsWith('trial-'))return null
  return <p className="text-xs font-bold text-teal">青训对抗 · 选边、时机和能力共同决定成败</p>
}

const label={shield:'防守',vision:'视野',ice:'射术',burst:'爆发'}
function grade(won:boolean,gap:number,limit:number){
  if(Math.abs(gap)<=limit)return won?'时机合适，赢下对抗':'时机合适，仍没能拦下'
  const early=gap<0?'提前':'太晚'
  return early+'出脚'+(won?'仍然成功':'，没能拦下')
}

function pct(value:number){return (value*100).toFixed(1)+'%'}

export function TrialContact({moment:m,gap,limit}:{moment:KeyMoment;gap:number;limit:number}){
  const last=sequenceView(m)?.last
  const id=m.sequence?.at(-1)
  if(!m.id.startsWith('trial-') || !last || !id || !m.duel?.field)return null
  const key=id.split('@')[0]
  const family=actionFamily(key)
  return <section aria-label="青训对抗复盘" className="mt-2 text-xs leading-5">
    <b className="text-lime-300">{grade(last.success,gap,limit)}</b>
    <p>青训看综合对抗。{label[family]} {m.duel[family]}，对手施压 {m.duel.field.pressure}。{last.option.labelZh}</p>
    <details><summary className="min-h-11 cursor-pointer py-3">查看本次对抗判定</summary>
      成功率 {pct(last.option.successChance)} · 判定值 {pct(last.roll)}。判定值低于成功率即通过。
      职业封堵演练需同时选对方向和时机。
    </details>
  </section>
}
