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
  const read=passLane(m,input,aim.timing)
  const names=players(w,r,right!==read.swapped)
  if(!names)return
  const {a,b}=names
  const o=m.outcome!
  if(!o.success)return '传向'+b+'的球被断了。'
  if(read.swapped)return '交叉换位后，'+b+'在'+(right?'右':'左')+'路接球'+(o.assist?'破门。':'射门被扑。')
  if(read.mark)return markedReply(read.mark,right,a,b,!!o.assist)
  const start=right && read.side===-1 && !read.closes?a+'在左路牵制中卫，你把球分给右路的':'你传到了，'
  return start+b+(o.assist?'接球破门。':'起脚被扑出。')
}


function markedReply(mark:number,right:boolean,a:string,b:string,goal:boolean){
  const end=goal?'破门。':'射门被扑。'
  if((mark>0)===right)return '绕过贴身盯防，'+b+'接球'+end
  if(right)return a+'把盯防带到左边，'+b+'从右路插上'+end
  return '对手盯着右路，你改找左路的'+a+'，接球后'+end
}
