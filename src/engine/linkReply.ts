import {finalBall,lanePass,parseTouch,passLane,passReceiver,type WorldState,type MatchReport,type KeyMoment} from '../domain'

function linkInput(m?:KeyMoment){
  if(!m?.directed || !m.id.includes(':wing:') || m.plan!=='link')return
  const input=m.outcome?.optionId
  if(!input || !finalBall(m,input) || !lanePass(m,input))return
  const aim=parseTouch(input)
  if(aim?.advanced)return {m,input,aim}
}

function players(w:WorldState,r:MatchReport,right:boolean){
  const side=r.homeId===w.clubId?'home':'away'
  const id=w.office?.pitch?.partner
  if(!id || !r.userPlayed || w.players[w.playerId].injury)return
  const partner=passReceiver(r,side,id)
  const target=passReceiver(r,side,id,right)
  if(partner?.id!==id || !target)return
  return {a:partner.nameZh??partner.name,b:target.nameZh??target.name}
}

export function linkReply(w:WorldState,r:MatchReport,moment?:KeyMoment){
  const ball=linkInput(moment)
  if(!ball)return
  const {m,input,aim}=ball
  const right=aim.x>50
  const names=players(w,r,right)
  if(!names)return
  const {a,b}=names
  const read=passLane(m,input,aim.timing)
  const o=m.outcome!
  if(!o.success)return '传向'+b+'的球被断了。'
  const start=right && read.side===-1 && !read.closes?a+'在左路牵制中卫，你把球分给右路的':'你传到了，'
  return start+b+(o.assist?'接球破门。':'起脚被扑出。')
}
