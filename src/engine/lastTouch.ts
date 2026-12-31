import {duelProfile,talentChoices,userEntryMinuteOf,type KeyMoment,type MatchGoal,type MatchReport,type WorldState} from '../domain'
import {createRng} from '../lib'
import {optionsFor} from './data/keyMomentOptions'
import {resolveOpponents} from './matchOpponent'
import {momentState} from './liveSpell'
import {appendSubAppearance,enterHalfTime} from './matchReport'

const prefix='km:read:lastTouch:'

function situation(r:MatchReport,g:MatchGoal) {
  if(!r.userStarted && g.minute===userEntryMinuteOf(r))return '替补登场 · 第一脚'
  const diff=(r.homeGoals-r.awayGoals)*(g.side==='home'?1:-1)
  return diff===-1?'扳平机会':diff===0?'打破僵局':'门前截击'
}

function chance(w:WorldState,r:MatchReport,g:MatchGoal):KeyMoment {
  const player=w.players[w.playerId]
  const gift=w.office?.gift??talentChoices(w.seed)[0]
  const opponents=resolveOpponents(w,r)
  const options=optionsFor('bigChance',{player,isHome:g.side==='home',opponents:opponents??undefined})
    .filter(o=>['shoot','square','chip'].includes(o.id))
  const prompt=g.isUserAssist?'队友已甩开盯防，送他一程还是自己来？':'球漏到了你脚下。门将冲出来了！'
  return {
    id:prefix+'lanes:craft:rushline:wing:readback:cinema:'+g.minute,kind:'bigChance',minute:g.minute,
    titleZh:situation(r,g),triggerZh:'禁区出现空当',
    promptZh:r.homeGoals+'–'+r.awayGoals+'　'+prompt,
    duel:duelProfile(player,gift,opponents?.marker,opponents?.keeper),options,
    defaultOptionId:g.isUserAssist?'square':'shoot',roll:createRng(w.seed,'last-touch',r.fixtureId,g.minute).next()
  }
}

export function lastTouch(w:WorldState,r:MatchReport,g:MatchGoal) {
  if(w.office?.pitch?.mode!=='manual' || !r.userPlayed || (!g.isUser && !g.isUserAssist))return
  if(g.minute<userEntryMinuteOf(r) || w.players[w.playerId].position==='GK')return
  if(r.events.some(e=>e.isUser && e.type==='injury' && e.minute<=g.minute))return
  r.keyMoments??=[]
  r.keyMoments.push(chance(w,r,g))
  r.keyMoments.sort((a,b)=>a.minute-b.minute)
  appendSubAppearance(r,w.players[w.playerId],g.minute)
  r.currentMinute=g.minute
  r.liveState={...momentState(g.side),carrierId:w.playerId}
  return r.liveState
}

export function finishTouch(r:MatchReport,m:KeyMoment) {
  if(!m.id.startsWith(prefix) || !m.outcome)return
  const side=r.liveState!.possession
  if(!m.outcome.success){
    const shot=m.options.find(o=>o.id===m.outcome!.optionId.split('@')[0])
    if(shot?.goalOnSuccess && r.stats)r.stats[side].shots++
    r.liveState=momentState(side==='home'?'away':'home')
  }
  if(m.minute===45)enterHalfTime(r)
}
