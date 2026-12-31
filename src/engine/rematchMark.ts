import {canExchange} from './returnPattern'
import {finalBall,parseTouch,passReceiver,type KeyMoment,type MatchReport,type WorldState} from '../domain'
import {previousFilm} from './previousFilm'

function assistant(m:KeyMoment){
  if(!m.directed || m.plan!=='link' || !m.outcome?.assist)return false
  const id=m.outcome.optionId
  return m.outcome.success && finalBall(m,id) && parseTouch(id)?.advanced
}

function scorer(w:WorldState){
  const r=previousFilm(w)
  if(!r?.userPlayed || r.status!=='final')return
  const own=r.homeId===w.clubId?'home':'away'
  if(r[own==='home'?'homeId':'awayId']!==w.clubId)return
  const ball=[...(r.keyMoments??[])].reverse().find(assistant)
  if(!ball)return
  return r.goals.find(g=>g.side===own && g.minute===ball.minute && g.assistId===w.playerId)?.scorerId
}

function matchSide(w:WorldState,r:MatchReport){
  const id=scorer(w)
  if(!id)return
  const side=r.homeId===w.clubId?'home':'away'
  const partner=w.office?.pitch?.partner
  const left=passReceiver(r,side,partner)
  const right=passReceiver(r,side,partner,true)
  if(!left || !right)return
  if(left.id===id)return 'L'
  if(right.id===id)return 'R'
}

export function markFinisher(w:WorldState,r:MatchReport,m?:KeyMoment){
  if(m?.plan!=='link' || !m.id.includes(':wing:') || m.id.includes(':mark') || m.kind==='save')return
  if(!m.id.includes(':exchange:') && canExchange(w,r))m.id+=':exchange:'
  const side=matchSide(w,r)
  if(side)m.id+=':mark'+side+':'
}
