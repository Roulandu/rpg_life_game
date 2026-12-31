import {createRng} from '../lib'
import type {KeyMoment,KeyMomentOption} from './matchTypes'

export function goalPlane(m:KeyMoment) {
  const rng=createRng(m.minute,m.id,m.roll,'height')
  const x=rng.int(15,30)
  const y=rng.int(18,31)
  return {x:rng.chance(.5)?x:100-x,y:rng.chance(.5)?y:100-y}
}

export function gloveResult(m:KeyMoment,o:KeyMomentOption,id:string,a:{x:number;y:number}){
  const p=goalPlane(m)
  const radius=12+(m.duel?.shield??55)/15
  const saved=Math.hypot(a.x-p.x,(a.y-p.y)*.72)<=radius
  const line=saved?'掌心托出射门':'手套没够到落点'
  return {...o,id,successChance:Number(saved),labelZh:o.labelZh+' · '+line}
}