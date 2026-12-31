import {controlWindow,defenseCredit,type KeyMoment} from '../../../domain'

/** 进窗口前 3 格进入慢动作，接触区间以半速通过。 */
export function readBeat(raw:number,timing:number,margin:number) {
  const start=timing-margin-3
  const width=2*margin+6
  if(raw<=start)return Math.round(raw)
  const slow=Math.min(width,(raw-start)/2)
  return Math.min(100,Math.round(raw-slow))
}

export function defendClock(moment:KeyMoment,id:string) {
  if(!moment.id.includes(':cinema:'))return
  const w=controlWindow(moment,id)
  return {timing:w.timing,margin:w.radius+3}
}

export function twoSteps(m:KeyMoment) {
  const result=defenseCredit(m)
  if(!m.outcome || !result || !['save','duel'].includes(m.kind))return
  if(result.outlet===false)return m.kind==='save'?'扑救成功 · 出球被断':'抢断成功 · 出球被断'
  if(!result.won && m.outcome.success)return '首下失位 · 补救成功'
}
