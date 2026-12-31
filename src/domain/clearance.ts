import { createRng } from '../lib'
import type { KeyMoment, KeyMomentOption } from './matchTypes'

export function groundExit(m: KeyMoment) {
  return m.kind === 'clearance' && m.id.includes(':exit:')
}

export function clearanceAction(m: KeyMoment, id: string) {
  if (!groundExit(m) || !/^(kick|seq):1:/.test(id)) return
  const key = id.split('@')[0].split(':')[2]
  if (['calm','link','safe','block'].includes(key)) return 'short'
  if (key==='touchline' && m.id.includes(':tempo:')) return 'sideline'
  if (['hoof','touchline','anticipate','solo'].includes(key)) return 'long'
  return 'turn'
}

export function longClearance(o: KeyMomentOption, id: string, power: number) {
  const hit = power >= 70 && power <= 94
  const result = power < 70 ? '没踢远' : power > 94 ? '用力过猛，出了边线' : '越过第一道逼抢'
  return { ...o, id, labelZh:o.labelZh+' · '+result, successChance:Number(hit) }
}

export function sidelinePress(m:KeyMoment,t:number) {
  const rng=createRng(m.minute,m.id,'sideline')
  const dir=rng.chance(.5)?1:-1
  const change=rng.int(32,67)
  const offset=Math.max(-1,Math.min(1,(change-t)/12))*dir
  return {offset,blocked:t<change?dir:-dir}
}

export function sidelineResult(m:KeyMoment,o:KeyMomentOption,id:string,a:{x:number;timing:number}) {
  const read=sidelinePress(m,a.timing)
  const pass=Math.abs(a.x-50)>=35 && Math.sign(a.x-50)!==read.blocked
  return {...o,id,labelZh:o.labelZh+(pass?' · 躲过逼抢，踢出边线':' · 近侧被封，球弹回禁区'),successChance:Number(pass)}
}
