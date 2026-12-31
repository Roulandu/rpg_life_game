import {createRng} from '../lib'
import type {KeyMoment, KeyMomentOption} from './matchTypes'

/** 五个横向截面。进攻者尝试变向，防守站在靠近球门中轴的一侧。 */
export function markLine(m:KeyMoment){
  const rng=createRng(m.minute,m.id,'jockey')
  const side=rng.chance(.5)?1:-1
  const cut=rng.chance(.5)?-1:1
  return [rng.int(7,13),rng.int(16,22),cut*rng.int(5,11),cut*rng.int(17,20),cut*rng.int(26,31)]
    .map(dx=>50+side*dx)
}

export function channelStep(m:KeyMoment,line:number[]){
  const seed=createRng(m.minute,m.id,'channels')
  const wing=(seed.chance(.5)?1:-1)*(line.at(-1)===75?-1:1)
  const cut=createRng(m.minute,m.id,'overlap',line.length).chance(.5)
  const doubleTeam=line.length>1 && line.at(-1)===line.at(-2)
  return {wing,wide:doubleTeam?line.at(-1)===25:cut}
}

function gradeChannels(m:KeyMoment,line:number[]) {
  const hits=line.map((n,i)=>n===(channelStep(m,line.slice(0,i)).wide?75:25))
  const count=hits.filter(Boolean).length
  return {count,hits,success:count>=4 && hits[4]===true}
}

export function gradeLine(m:KeyMoment,line:number[]){
  if (m.id.includes(':cinema:'))return gradeChannels(m,line)
  const route=markLine(m)
  const width=7+Math.round((m.duel?.shield??50)/16)
  const hits=route.map((x,i)=>Math.abs(x-line[i])<=width)
  const count=hits.filter(Boolean).length
  return {count,hits,success:count>=4 && hits[4]}
}

export function switchLane(m:KeyMoment) {
  const cut=m.id.includes(':cutIn:')
  if(!cut && !m.id.includes(':overlap:'))return
  const rng=createRng(m.minute,m.id,'cross-run')
  const side=rng.chance(.5)?1:-1
  const offset=cut?rng.int(-6,6):rng.int(23,34)
  return {x:50+side*offset,side,cut}
}

export function jockeyResult(m:KeyMoment,o:KeyMomentOption,id:string){
  const line=id.split('@')[1].replace(/!$/,'').split(',').map(Number)
  const lane=switchLane(m)
  if(lane){
    const win=Math.abs(line[0]-lane.x)<=10
    return {...o,id,successChance:Number(win),labelZh:o.labelZh+(win?' · 抢先截断回传':' · 漏过接应点')}
  }
  const {count,success}=gradeLine(m,line)
  const text=success?'封住内线，把人逼到边路':'内侧露出空当，被对手切入'
  return {...o,id,successChance:Number(success),labelZh:o.labelZh+' · 跟住 '+count+'/5 · '+text}
}
