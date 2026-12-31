import {sequenceView,type KeyMoment} from '../../../domain'

export function wonSecond(m:KeyMoment){
  return !!sequenceView({...m,sequence:m.sequence?.slice(0,2)})?.last?.success
}

function warning(m:KeyMoment){
  if(!m.sequence?.length)return '对手射正 · 这球必须挡住'
  if(sequenceView(m)?.stage==='press')return '再扑一次！失守就会丢球'
  return '已经挡出 · 抬头找反击'
}

export function TargetShot({moment}:{moment:KeyMoment}){
  if(!moment.id.includes(':onframe:') || moment.outcome)return null
  return <p className="my-1 border-l-4 border-orange-400 bg-slate-950 px-2 py-1 text-sm font-bold text-orange-200" aria-label="射正威胁">
    {warning(moment)}
  </p>
}

export function shotLabel(m:KeyMoment,won:boolean,recovered:boolean){
  if(!m.id.includes(':onframe:'))return
  return won || recovered?'射正被挡出':'射正入网'
}
