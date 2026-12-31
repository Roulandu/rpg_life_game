import {openPlay} from './scouting'
import {protectsGoal} from './situations'
import type {KeyMoment,MatchReport} from './matchTypes'
import {lastCorner} from './keeperScout'

type Side='L'|'R'
export type FilmRead={kind:'bait'|'screen'|'study'|'rebound';side:Side;minute:number}

function readInput(input:string) {
  const [key,raw]=input.split('@')
  if (!raw || raw.split(',').length!==5 || key.endsWith('jockey'))return
  const x=Number(raw.split(',')[0])
  if (x===50 || !Number.isFinite(x))return
  return {key,x}
}

function action(m:KeyMoment):FilmRead|undefined {
  if (!m.directed || !m.outcome || m.kind==='headerDuel') return
  const aim=readInput(m.sequence?.[0]??m.outcome.optionId)
  if(!aim)return
  const {key,x}=aim
  const side=x<50?'L':'R'
  if (['duel','save'].includes(m.kind))return {kind:'bait',side,minute:m.minute}
  if (/:(split|combine|link|square|safe|master)$/.test(key))return {kind:'screen',side,minute:m.minute}
}

export function filmRead(r?:MatchReport|null):FilmRead|undefined {
  if (!r?.userPlayed || r.status!=='final')return
  const candidates=[...(r.keyMoments??[])].reverse()
  const follow=candidates.find(m=>m.directed && m.outcome?.goal && m.outcome.optionId.includes(':rebound@'))
  if(follow){
    const aim=readInput(follow.outcome!.optionId)
    if(aim)return {kind:'rebound',side:aim.x<50?'L':'R',minute:follow.minute}
  }
  const corner=lastCorner(r)
  if (corner) {
    const shot=candidates.find(m=>lastCorner({...r,keyMoments:[m]})===corner)
    if(shot)return {kind:'study',side:corner,minute:shot.minute}
  }
  for (const m of candidates) {
    const read=action(m)
    if (read)return read
  }
}

export function baitSide(m:KeyMoment) {
  return m.id.includes(':baitL:')?-1:m.id.includes(':baitR:')?1:0
}

export function showSide(m:KeyMoment,phase:number,final:number) {
  if(m.id.includes(':disguise:'))return phase<.8?-final:final
  const side=baitSide(m)
  return side && phase<.54?side:final
}

export function applyFilm(ms:KeyMoment[],read?:FilmRead) {
  if (!read || read.kind==='study')return
  if(read.kind==='rebound'){
    const attack=ms.filter(openPlay).slice(0,2).find(m=>m.id.startsWith('km:read:') && !protectsGoal(m))
    if(attack)attack.id+=':rebound'+read.side+':'
    return
  }
  const first=ms.find(m=>read.kind==='bait'
    ? m.kind==='duel' || (m.kind==='save' && !m.id.includes(':cross:'))
    : m.id.startsWith('km:read:') && !['penalty','freeKick','duel'].includes(m.kind))
  if (first)first.id+=':'+read.kind+read.side+':'
}
