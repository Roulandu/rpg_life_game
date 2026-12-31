import type {KeyMoment} from './matchTypes'
import {aerialEnd} from './situations'
import {createRng} from '../lib'

export function boxRun(m:KeyMoment) {
  if (aerialEnd(m)!=='defend' || !m.id.includes(':readback:')) return
  return createRng(m.minute,m.id,'inside-run').chance(.5) ? 91 : 92
}

export function boxWindow(m:KeyMoment,power:number,timing:number,radius:number) {
  const run=boxRun(m)
  const marking=!!run && (power===91 || power===92)
  if(!marking) return {timing,margin:radius+3,note:''}
  const forced=run===power
  if (forced) return {timing,margin:radius+6,note:'迫使中锋绕行'}
  return {timing:timing-8,margin:radius,note:'中锋抢进内线'}
}
