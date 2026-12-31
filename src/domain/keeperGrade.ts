import type {KeyMoment} from './matchTypes'
import {defenseCredit} from './defenseCredit'
import {sequenceView} from './sequence'

function recovery(m:KeyMoment) {
  const second=m.sequence?.[1]
  if(!second || !/^seq:2:(recover|press)(@|$)/.test(second))return false
  if(m.sequence!.length===2)return !!m.outcome?.success
  return !!sequenceView({...m,sequence:m.sequence!.slice(0,2)})?.last?.success
}

function value(m:KeyMoment,won:boolean,outlet?:boolean){
  if(!won)return recovery(m)?0:-.2
  if(outlet==null)return .3
  return outlet?.4:.2
}

/** 密集防守用首防和后续处理计一次，进球及助攻仍由独立结算处理。 */
export function keeperGrade(moments:KeyMoment[]){
  const rows=new Map<KeyMoment,number>()
  for(const m of moments){
    if(m.duel?.field?.role!=='GK')continue
    const c=defenseCredit(m)
    if(c)rows.set(m,value(m,c.won,c.outlet))
  }
  if(rows.size<3)rows.clear()
  return rows
}
