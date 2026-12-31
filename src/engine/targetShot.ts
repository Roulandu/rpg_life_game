import {defenseCredit,sequenceView,type KeyMoment,type MatchReport,type MatchSide} from '../domain'
import {addBeatStats,enterHalfTime} from './matchReport'
import {goalState} from './liveSpell'

function recovery(m:KeyMoment){
  if(!m.sequence?.[1]?.match(/^seq:2:(press|recover)(@|$)/))return false
  const play=sequenceView({...m,sequence:m.sequence.slice(0,2)})
  return !!play?.last?.success
}

export function settleTarget(r:MatchReport,m:KeyMoment,side:MatchSide,concede:(side:MatchSide)=>void){
  const first=defenseCredit(m)
  const o=m.outcome
  if(!first || !o)return
  const held=first.won || recovery(m)
  if(held){
    addBeatStats(r,{home:{},away:{},[side]:{shots:1,shotsOnTarget:1}})
    o.textZh=(first.won?'首扑挡出':'补救挡出')+'这脚射正。'+o.textZh
  }else{
    concede(side)
    r.liveState=goalState(side)
    o.textZh='没能挡住射正，比分变为 '+r.homeGoals+'–'+r.awayGoals+'。'
  }
  if(m.minute===45)enterHalfTime(r)
}
