import {aerialEnd,sequenceView,defenseCredit,protectsGoal,userEntryMinuteOf,type MatchReport,type KeyMoment,type MatchSide} from '../../../domain'

function atMinute(match:MatchReport,minute:number,own:MatchSide) {
  let difference=0
  let behind=false
  const goals=match.goals.filter(g=>g.minute<=minute).sort((a,b)=>a.minute-b.minute)
  for (const goal of goals) {
    difference+=goal.side===own?1:-1
    if(difference<0)behind=true
  }
  return {difference,behind,now:goals.filter(g=>g.minute===minute)}
}

function scoring(diff:number,behind:boolean){
  if(diff===0)return {frame:1,call:'扳平了！'}
  if(diff<0)return {frame:5,call:'扳回一球！'}
  if(diff>1)return {frame:7,call:'扩大领先！'}
  return behind?{frame:0,call:'反超了！'}:{frame:7,call:'领先了！'}
}

function defended(diff:number){
  if(diff>0)return {frame:4,call:'守住了领先！'}
  if(diff===0)return {frame:4,call:'还是平局！'}
  return {frame:5,call:'反击！往前跑！'}
}

function response(m:KeyMoment,diff:number,conceded:boolean) {
  if(conceded)return {frame:3,call:diff===0?'被追平了……':'丢球了……'}
  const first=defenseCredit(m)
  if(first?.outlet===false)return {frame:2,call:'回来！再盯一次！'}
  if(first?.won && m.kind!=='clearance')return defended(diff)
  if(!m.outcome!.success)return {frame:3,call:protectsGoal(m)?'赶紧补位！':'就差一点！'}
  if(m.minute>=80 && diff>0)return {frame:2,call:'别急，稳住！'}
  return {frame:5,call:'下一脚，看这边！'}
}

function transition(m:KeyMoment) {
  const stage=sequenceView(m)?.stage
  if(stage==='loose')return {frame:5,call:'第二点！'}
  if(stage==='press')return {frame:2,call:'快补位！'}
  if(stage==='counter')return {frame:5,call:'看我跑位！'}
  if(stage==='finish')return {frame:5,call:'门前有机会！'}
}

function expectPlay(m:KeyMoment,diff:number,goals:number){
  if(m.sequence?.length)return transition(m)
  const end=aerialEnd(m)
  if(end)return end==='attack'?{frame:5,call:'冲上去抢点！'}:{frame:2,call:'盯人，解围！'}
  if(m.kind==='penalty')return {frame:6,call:goals===2?'帽子戏法？':'沉住气！'}
  if(m.plan)return {frame:5,call:'照约定来！'}
  return fromScore(m,diff)
}

function fromScore(m:KeyMoment,diff:number){
  if(diff>0)return {frame:2,call:'守住领先！'}
  if(diff<0)return {frame:5,call:'再追一球！'}
  if(protectsGoal(m))return {frame:2,call:'别让他过！'}
  if(m.minute>=80)return {frame:2,call:'最后几分钟！'}
  return {frame:6,call:''}
}

function tally(r:MatchReport,m:KeyMoment,own:MatchSide){
  return r.goals.filter(g=>g.side===own && g.isUser && g.minute<m.minute).length
}

function userSide(r:MatchReport) {
  if(r.lineups?.home.some(p=>p.isUser))return 'home'
  if(r.lineups?.away.some(p=>p.isUser))return 'away'
}

export function crowdReaction(r:MatchReport,m:KeyMoment) {
  const own=userSide(r)
  if(!own || !r.userPlayed || m.minute<userEntryMinuteOf(r))return
  if(r.events.some(e=>e.isUser && e.type==='injury' && e.minute<m.minute))return
  const {difference,behind,now}=atMinute(r,m.minute,own)
  const o=m.outcome
  if(!o)return expectPlay(m,difference,tally(r,m,own))
  if(!o.goal && !o.assist)return response(m,difference,now.some(g=>g.side!==own))
  const goal=now.find(g=>g.side===own && g.fromKeyMoment && (o.goal?g.isUser:g.isUserAssist))
  if(!goal)return
  const reaction=scoring(difference,behind)
  return {...reaction,call:goal.scorerName+'，'+reaction.call}
}
